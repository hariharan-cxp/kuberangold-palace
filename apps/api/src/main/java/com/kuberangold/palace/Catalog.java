package com.kuberangold.palace;

import java.math.BigDecimal;
import java.net.URI;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/catalog")
public class Catalog {
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final StaffAccess staff;

    Catalog(JdbcTemplate db, ObjectMapper json, StaffAccess staff) {
        this.db = db;
        this.json = json;
        this.staff = staff;
    }

    record Category(String slug, String name) {}
    record Media(String url, String alt) {}
    record Details(String name, String description, String metal, List<Media> media) {}
    record VariantDetails(String size, String purity, String weight, String metalCharge,
            String makingCharge, String stoneCharge, String tax) {}
    record Variant(String sku, int stock, String price, VariantDetails details) {}
    record Product(String slug, String category, String status, int revision, Details details, List<Variant> variants) {}
    record PublicVariant(String sku, boolean available, String price, VariantDetails details) {}
    record PublicProduct(String slug, String category, Details details, List<PublicVariant> variants) {}
    record ProductChange(Product product, String reason) {}
    record Collection(String slug, String name, String image, String imageAlt, List<String> products) {}

    @GetMapping("/categories")
    List<Category> categories() {
        return db.query("select slug, name from palace.category order by name",
            (row, index) -> new Category(row.getString(1), row.getString(2)));
    }

    @GetMapping("/products")
    List<PublicProduct> browse(@RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "") String category, @RequestParam(defaultValue = "") String metal) {
        return db.queryForList("""
            select slug from palace.product where status = 'published'
            and (? = '' or category = ?) and (? = '' or details->>'metal' = ?)
            and (strpos(lower(details->>'name'), lower(?)) > 0 or ? = '')
            order by details->>'name', slug
            """, String.class, category, category, metal, metal, q.strip(), q.strip())
            .stream().map(this::findProduct).filter(product -> "published".equals(product.status()))
            .map(Catalog::publicView).toList();
    }

    @GetMapping("/products/{slug}")
    PublicProduct published(@PathVariable String slug) {
        Product product = findProduct(slug);
        if (!"published".equals(product.status())) throw missing();
        return publicView(product);
    }

    @GetMapping("/collections")
    List<Collection> collections() {
        return listCollections(true);
    }

    @GetMapping("/collections/{slug}")
    Collection collection(@PathVariable String slug) {
        Collection result = findCollection(slug, true);
        if (result.products().isEmpty()) throw missing();
        return result;
    }

    @GetMapping("/staff/products")
    List<Product> staffProducts(@RequestHeader(value = "Authorization", required = false) String token) {
        staff.requireStaff(token);
        return db.queryForList("select slug from palace.product order by details->>'name', slug", String.class)
            .stream().map(this::findProduct).toList();
    }

    @GetMapping("/staff/products/{slug}")
    Product staffProduct(@RequestHeader(value = "Authorization", required = false) String token, @PathVariable String slug) {
        staff.requireStaff(token);
        return findProduct(slug);
    }

    @PutMapping("/staff/products/{slug}")
    @Transactional
    Product saveProduct(@RequestHeader(value = "Authorization", required = false) String token, @PathVariable String slug,
            @RequestBody ProductChange change) {
        String actor = staff.requireStaff(token);
        Product product = change.product();
        require(product != null && slug.equals(product.slug()), "Product slug does not match.");
        validate(product);
        require(text(change.reason(), 250), "Enter a reason for this change.");
        Product previous = null;
        try {
            if (product.revision() == 0) {
                db.update("insert into palace.product values (?, ?, ?, 1, ?::jsonb)",
                    slug, product.category(), product.status(), write(product.details()));
            } else {
                var revisions = db.queryForList("select revision from palace.product where slug = ? for update", Integer.class, slug);
                if (revisions.isEmpty() || revisions.getFirst() != product.revision()) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "This product changed. Reload it before saving.");
                }
                previous = findProduct(slug);
                db.update("update palace.product set category = ?, status = ?, revision = revision + 1, details = ?::jsonb where slug = ?",
                    product.category(), product.status(), write(product.details()), slug);
            }
            if (previous != null) {
                Set<String> submittedSkus = new HashSet<>();
                product.variants().forEach(variant -> submittedSkus.add(variant.sku()));
                require(previous.variants().stream().allMatch(variant -> submittedSkus.contains(variant.sku())),
                    "Existing SKUs must be retained. Set stock to zero for unavailable variants.");
            }
            int position = 0;
            for (Variant variant : product.variants()) {
                int affected = db.update("""
                    insert into palace.variant values (?, ?, ?, ?, ?, ?::jsonb)
                    on conflict (sku) do update set position = excluded.position, stock = excluded.stock,
                        price = excluded.price, details = excluded.details
                    where palace.variant.product_slug = excluded.product_slug
                    """, variant.sku(), slug, position++, variant.stock(), new BigDecimal(variant.price()), write(variant.details()));
                if (affected == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "A SKU is already in use.");
            }
            Product saved = findProduct(slug);
            audit(slug, actor, change.reason(), previous, saved);
            return saved;
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A product slug or SKU is already in use.");
        }
    }

    @GetMapping("/staff/collections")
    List<Collection> staffCollections(@RequestHeader(value = "Authorization", required = false) String token) {
        staff.requireStaff(token);
        return listCollections(false);
    }

    @PutMapping("/staff/collections/{slug}")
    @Transactional
    Collection saveCollection(@RequestHeader(value = "Authorization", required = false) String token,
            @PathVariable String slug, @RequestBody Collection collection) {
        String actor = staff.requireStaff(token);
        require(slug.equals(collection.slug()) && slug(slug), "Enter a valid collection slug.");
        require(text(collection.name(), 120) && media(new Media(collection.image(), collection.imageAlt())), "Enter a name and a valid image with alt text.");
        require(collection.products() != null && collection.products().size() <= 100, "Select up to 100 products.");
        Set<String> selected = new HashSet<>();
        for (String product : collection.products()) {
            require(slug(product) && selected.add(product), "Select unique product slugs.");
            findProduct(product);
        }
        db.update("insert into palace.collection values (?, ?, ?, ?) on conflict do nothing",
            slug, collection.name(), collection.image(), collection.imageAlt());
        db.queryForList("select slug from palace.collection where slug = ? for update", String.class, slug);
        Collection previous = findCollection(slug, false);
        db.update("update palace.collection set name = ?, image = ?, image_alt = ? where slug = ?",
            collection.name(), collection.image(), collection.imageAlt(), slug);
        db.update("delete from palace.collection_product where collection_slug = ?", slug);
        int position = 0;
        for (String product : collection.products()) {
            db.update("insert into palace.collection_product values (?, ?, ?)", slug, product, position++);
        }
        audit(slug, actor, "Saved collection", previous, collection);
        return collection;
    }

    private List<Collection> listCollections(boolean publishedOnly) {
        return db.queryForList("select slug from palace.collection order by name, slug", String.class)
            .stream().map(slug -> findCollection(slug, publishedOnly))
            .filter(collection -> !publishedOnly || !collection.products().isEmpty()).toList();
    }

    private Collection findCollection(String slug, boolean publishedOnly) {
        List<String> products = db.queryForList("""
            select p.slug from palace.collection_product cp join palace.product p on p.slug = cp.product_slug
            where cp.collection_slug = ? and (not ? or p.status = 'published')
            order by cp.position
            """, String.class, slug, publishedOnly);
        Collection collection = db.query("""
            select name, image, image_alt from palace.collection where slug = ?
            """, (row, index) -> new Collection(slug, row.getString(1), row.getString(2), row.getString(3), products), slug)
            .stream().findFirst().orElseThrow(Catalog::missing);
        return collection;
    }

    private Product findProduct(String slug) {
        JsonNode snapshot = db.query("""
            select jsonb_build_object('slug', p.slug, 'category', p.category, 'status', p.status,
                'revision', p.revision, 'details', p.details, 'variants', coalesce((
                    select jsonb_agg(jsonb_build_object('sku', v.sku, 'stock', v.stock,
                      'price', v.price::text, 'details', v.details) order by v.position)
                    from palace.variant v where v.product_slug = p.slug), '[]'::jsonb))::text
            from palace.product p where p.slug = ?
            """, (row, index) -> json.readTree(row.getString(1)), slug).stream().findFirst().orElseThrow(Catalog::missing);
        return json.treeToValue(snapshot, Product.class);
    }

    private void validate(Product product) {
        require(slug(product.slug()) && !"new".equals(product.slug()) && product.status() != null && Set.of("draft", "published", "archived").contains(product.status()), "Enter a valid slug and status.");
        require(categories().stream().anyMatch(category -> category.slug().equals(product.category())), "Choose a category.");
        Details details = product.details();
        require(details != null && text(details.name(), 120) && details.metal() != null && Set.of("gold", "silver").contains(details.metal()), "Enter the product name and metal.");
        require(details.description() == null || details.description().length() <= 3000, "Description must be 3,000 characters or fewer.");
        require(details.media() != null && details.media().size() <= 8 && details.media().stream().allMatch(Catalog::media), "Provide valid image URLs and alt text.");
        require(product.variants() != null && product.variants().size() <= 30, "Enter up to 30 variants.");
        if ("published".equals(product.status())) {
            require(text(details.description(), 3000) && !details.media().isEmpty() && !product.variants().isEmpty(),
                "Publishing requires a description, photo, and at least one variant.");
        }
        Set<String> skus = new HashSet<>();
        for (Variant variant : product.variants()) {
            require(variant != null && variant.sku() != null && variant.sku().matches("[A-Z0-9][A-Z0-9-]{1,49}")
                && skus.add(variant.sku()), "Enter a unique SKU using uppercase letters, numbers and hyphens.");
            require(variant.stock() >= 0, "Stock cannot be negative.");
            BigDecimal price = decimal(variant.price(), 12, 2);
            require(price.signum() > 0, "Price must be greater than zero.");
            VariantDetails spec = variant.details();
            require(spec != null && text(spec.size(), 60) && text(spec.purity(), 60), "Enter a size and purity for each variant.");
            require(decimal(spec.weight(), 7, 3).signum() > 0, "Weight must be greater than zero.");
            if (spec.metalCharge() != null || spec.makingCharge() != null || spec.stoneCharge() != null || spec.tax() != null) {
                BigDecimal total = decimal(spec.metalCharge(), 12, 2).add(decimal(spec.makingCharge(), 12, 2))
                    .add(decimal(spec.stoneCharge(), 12, 2)).add(decimal(spec.tax(), 12, 2));
                require(total.compareTo(price) == 0, "Price components must add up to the selling price.");
            }
        }
    }

    private static BigDecimal decimal(String input, int digits, int scale) {
        require(input != null && input.matches("[0-9]{1," + digits + "}(\\.[0-9]{1," + scale + "})?"), "Enter a valid non-negative decimal amount.");
        return new BigDecimal(input);
    }

    private static boolean media(Media media) {
        if (media == null || !text(media.alt(), 180) || !text(media.url(), 1000)) return false;
        if (media.url().matches("/palace/[a-zA-Z0-9/_-]+\\.(jpg|jpeg|png|webp|avif)")) return true;
        try {
            URI uri = URI.create(media.url());
            return "https".equals(uri.getScheme()) && uri.getHost() != null && uri.getUserInfo() == null;
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }

    private static boolean text(String value, int max) {
        return value != null && !value.isBlank() && value.length() <= max;
    }

    private static boolean slug(String value) {
        return value != null && value.length() <= 100 && value.matches("[a-z0-9]+(-[a-z0-9]+)*");
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Catalog record not found.");
    }

    private String write(Object value) {
        return value == null ? null : json.writeValueAsString(value);
    }

    private void audit(String slug, String actor, String reason, Object previous, Object resulting) {
        db.update("""
            insert into palace.catalog_activity (record_slug, actor, reason, previous, resulting)
            values (?, ?, ?, ?::jsonb, ?::jsonb)
            """, slug, actor, reason, write(previous), write(resulting));
    }

    private static PublicProduct publicView(Product product) {
        return new PublicProduct(product.slug(), product.category(), product.details(),
            product.variants().stream().map(variant ->
                new PublicVariant(variant.sku(), variant.stock() > 0, variant.price(), variant.details())).toList());
    }
}
