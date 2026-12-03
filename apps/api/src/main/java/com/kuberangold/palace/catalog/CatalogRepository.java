package com.kuberangold.palace.catalog;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** SQL access to the palace catalog tables. */
@Repository
class CatalogRepository {
    private final JdbcTemplate db;
    private final ObjectMapper json;

    CatalogRepository(JdbcTemplate db, ObjectMapper json) {
        this.db = db;
        this.json = json;
    }

    static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Catalog record not found.");
    }

    /** Categories in display order: by position (unset last), then name. */
    List<Category> findCategories(boolean activeOnly) {
        return db.query("""
            select slug, name, image, image_alt, position, active from palace.category
            where active or not ? order by position nulls last, name
            """, (row, index) -> new Category(row.getString(1), row.getString(2), row.getString(3), row.getString(4),
                row.getObject(5, Integer.class), row.getBoolean(6)), activeOnly);
    }

    /** Creates the category if new, then locks its row; returns the saved state before this change (null when new). */
    Category insertAndLockCategory(Category category) {
        Category previous = findCategories(false).stream().filter(c -> c.slug().equals(category.slug())).findFirst().orElse(null);
        db.update("insert into palace.category (slug, name, image, image_alt, position, active) values (?, ?, ?, ?, ?, ?) on conflict do nothing",
            category.slug(), category.name(), category.image(), category.imageAlt(), category.position(), category.active());
        db.queryForList("select slug from palace.category where slug = ? for update", String.class, category.slug());
        return previous;
    }

    void updateCategory(Category category) {
        db.update("update palace.category set name = ?, image = ?, image_alt = ?, position = ?, active = ? where slug = ?",
            category.name(), category.image(), category.imageAlt(), category.position(), category.active(), category.slug());
    }

    /** True when another category already uses this name (ignoring case and spaces at the ends). */
    boolean categoryNameTaken(String slug, String name) {
        return Boolean.TRUE.equals(db.queryForObject(
            "select exists (select 1 from palace.category where slug <> ? and lower(btrim(name)) = lower(btrim(?)))", Boolean.class, slug, name));
    }

    int countPublishedInCategory(String category) {
        Integer count = db.queryForObject("select count(*) from palace.product where category = ? and status = 'published'", Integer.class, category);
        return count == null ? 0 : count;
    }

    List<String> findPublishedProductSlugs(String query, String category, String metal) {
        return db.queryForList("""
            select slug from palace.product where status = 'published'
            and (? = '' or category = ?) and (? = '' or details->>'metal' = ?)
            and (strpos(lower(details->>'name'), lower(?)) > 0 or ? = '')
            order by details->>'name', slug
            """, String.class, category, category, metal, metal, query, query);
    }

    List<String> findAllProductSlugs() {
        return db.queryForList("select slug from palace.product order by details->>'name', slug", String.class);
    }

    /** Loads a product with its variants in display order, or throws 404. */
    Product findProduct(String slug) {
        JsonNode snapshot = db.query("""
            select jsonb_build_object('slug', p.slug, 'category', p.category, 'status', p.status, 'lowStockAt', p.low_stock_at,
                'revision', p.revision, 'details', p.details, 'variants', coalesce((
                    select jsonb_agg(jsonb_build_object('sku', v.sku, 'stock', v.stock,
                      'price', v.price::text, 'details', v.details) order by v.position)
                    from palace.variant v where v.product_slug = p.slug), '[]'::jsonb))::text
            from palace.product p where p.slug = ?
            """, (row, index) -> json.readTree(row.getString(1)), slug).stream().findFirst().orElseThrow(CatalogRepository::notFound);
        return json.treeToValue(snapshot, Product.class);
    }

    void insertProduct(Product product) {
        db.update("insert into palace.product (slug, category, status, revision, details, low_stock_at) values (?, ?, ?, 1, ?::jsonb, coalesce(?, 2))",
            product.slug(), product.category(), product.status(), toJson(product.details()), product.lowStockAt());
    }

    /** Locks the product row and returns its current revision, or null when it does not exist. */
    Integer lockProductRevision(String slug) {
        var revisions = db.queryForList("select revision from palace.product where slug = ? for update", Integer.class, slug);
        return revisions.isEmpty() ? null : revisions.getFirst();
    }

    void updateProduct(Product product) {
        db.update("""
            update palace.product set category = ?, status = ?, revision = revision + 1, details = ?::jsonb, low_stock_at = coalesce(?, low_stock_at)
            where slug = ?""", product.category(), product.status(), toJson(product.details()), product.lowStockAt(), product.slug());
    }

    /** The product's SKU number, taking the next one from the running sequence the first time it is needed. */
    int productSkuNumber(String productSlug) {
        db.update("update palace.product set sku_number = nextval('palace.product_sku_number_seq') where slug = ? and sku_number is null", productSlug);
        return db.queryForObject("select sku_number from palace.product where slug = ?", Integer.class, productSlug);
    }

    /**
     * The category's short SKU code (RNG for Rings). A category without one gets one made from its name the first time a
     * product in it needs a SKU: its first letter and next consonants, then a digit if that code is taken.
     */
    String categorySkuCode(String categorySlug) {
        String code = db.queryForObject("select sku_code from palace.category where slug = ? for update", String.class, categorySlug);
        if (code != null) return code;
        String name = db.queryForObject("select name from palace.category where slug = ?", String.class, categorySlug);
        String letters = name.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
        if (letters.isEmpty()) letters = "CAT";
        StringBuilder base = new StringBuilder(letters.substring(0, 1));
        for (char c : letters.substring(1).toCharArray()) if (base.length() < 3 && "AEIOU".indexOf(c) < 0) base.append(c);
        for (char c : letters.substring(1).toCharArray()) if (base.length() < 3 && "AEIOU".indexOf(c) >= 0) base.append(c);
        while (base.length() < 3) base.append('X');
        for (int n = 1; ; n++) {
            String candidate = n == 1 ? base.toString() : base.substring(0, 3) + n;
            if (db.update("update palace.category set sku_code = ? where slug = ? and not exists (select 1 from palace.category where sku_code = ?)",
                candidate, categorySlug, candidate) > 0) return candidate;
        }
    }

    boolean skuExists(String sku) {
        return Boolean.TRUE.equals(db.queryForObject("select exists (select 1 from palace.variant where sku = ?)", Boolean.class, sku));
    }

    /**
     * Inserts or updates a SKU. Returns false when the SKU already belongs to another product. Stock is never
     * set here: new SKUs start at zero and stock changes only through receipts and adjustments (the stock ledger).
     */
    boolean upsertVariant(String productSlug, int position, Variant variant) {
        return db.update("""
            insert into palace.variant values (?, ?, ?, ?, ?, ?::jsonb)
            on conflict (sku) do update set position = excluded.position,
                price = excluded.price, details = excluded.details
            where palace.variant.product_slug = excluded.product_slug
            """, variant.sku(), productSlug, position, 0, new BigDecimal(variant.price()), toJson(variant.details())) > 0;
    }

    List<String> findCollectionSlugs() {
        return db.queryForList("select slug from palace.collection order by name, slug", String.class);
    }

    /** Loads a collection; with publishedOnly, unpublished products are left out of its list. Throws 404 when missing. */
    ProductCollection findCollection(String slug, boolean publishedOnly) {
        List<String> products = db.queryForList("""
            select p.slug from palace.collection_product cp join palace.product p on p.slug = cp.product_slug
            where cp.collection_slug = ? and (not ? or p.status = 'published')
            order by cp.position
            """, String.class, slug, publishedOnly);
        return db.query("""
            select name, image, image_alt, active, homepage_position from palace.collection where slug = ?
            """, (row, index) -> new ProductCollection(slug, row.getString(1), row.getString(2), row.getString(3), products, row.getBoolean(4),
                row.getObject(5, Integer.class)), slug)
            .stream().findFirst().orElseThrow(CatalogRepository::notFound);
    }

    /** Creates the collection if new, then locks its row for the rest of the transaction. */
    void insertAndLockCollection(ProductCollection collection) {
        db.update("insert into palace.collection (slug, name, image, image_alt, active, homepage_position) values (?, ?, ?, ?, ?, ?) on conflict do nothing",
            collection.slug(), collection.name(), collection.image(), collection.imageAlt(), collection.active(), collection.homepagePosition());
        db.queryForList("select slug from palace.collection where slug = ? for update", String.class, collection.slug());
    }

    void replaceCollection(ProductCollection collection) {
        db.update("update palace.collection set name = ?, image = ?, image_alt = ?, active = ?, homepage_position = ? where slug = ?",
            collection.name(), collection.image(), collection.imageAlt(), collection.active(), collection.homepagePosition(), collection.slug());
        db.update("delete from palace.collection_product where collection_slug = ?", collection.slug());
        int position = 0;
        for (String product : collection.products()) {
            db.update("insert into palace.collection_product values (?, ?, ?)", collection.slug(), product, position++);
        }
    }

    /** New SKUs start their stock history at zero; stock then changes only through the stock ledger. */
    void openStockHistory(String productSlug, String actor) {
        db.update("""
            insert into palace.stock_movement (sku, change, stock_after, kind, reason, actor)
            select v.sku, 0, v.stock, 'opening', 'New SKU', ? from palace.variant v
            where v.product_slug = ? and not exists (select 1 from palace.stock_movement m where m.sku = v.sku)
            """, actor, productSlug);
    }

    /** Product saves only (a product record has variants), so a category or collection with the same slug is left out. */
    List<HistoryEntry> findProductHistory(String slug) {
        return db.query("""
            select a.occurred_at, a.actor, s.full_name, a.reason, a.previous::text, a.resulting::text
            from palace.catalog_activity a left join palace.staff s on s.email = a.actor
            where a.record_slug = ? and a.resulting -> 'variants' is not null
            order by a.occurred_at desc, a.id desc limit 50
            """, (row, index) -> new HistoryEntry(row.getTimestamp(1).toInstant(), row.getString(2), row.getString(3), row.getString(4),
                row.getString(5) == null ? null : json.readTree(row.getString(5)), json.readTree(row.getString(6))), slug);
    }

    /** Category records have a position and neither variants (products) nor a homepage position (collections). */
    private static final String IS_CATEGORY = "jsonb_exists(a.resulting, 'position') and not jsonb_exists(a.resulting, 'variants') "
        + "and not jsonb_exists(a.resulting, 'homepagePosition')";

    List<HistoryEntry> findCategoryHistory(String slug) {
        return db.query("""
            select a.occurred_at, a.actor, s.full_name, a.reason, a.previous::text, a.resulting::text
            from palace.catalog_activity a left join palace.staff s on s.email = a.actor
            where a.record_slug = ? and""" + " " + IS_CATEGORY + " order by a.occurred_at desc, a.id desc limit 50", this::historyEntry, slug);
    }

    List<HistoryEntry> findLatestCategoryChanges() {
        return db.query("""
            select distinct on (a.record_slug) a.occurred_at, a.actor, s.full_name, a.reason, null, a.resulting::text
            from palace.catalog_activity a left join palace.staff s on s.email = a.actor
            where""" + " " + IS_CATEGORY + " order by a.record_slug, a.occurred_at desc, a.id desc", this::historyEntry);
    }

    private HistoryEntry historyEntry(java.sql.ResultSet row, int index) throws java.sql.SQLException {
        return new HistoryEntry(row.getTimestamp(1).toInstant(), row.getString(2), row.getString(3), row.getString(4),
            row.getString(5) == null ? null : json.readTree(row.getString(5)), json.readTree(row.getString(6)));
    }

    void recordActivity(String slug, String actor, String reason, Object previous, Object resulting) {
        db.update("""
            insert into palace.catalog_activity (record_slug, actor, reason, previous, resulting)
            values (?, ?, ?, ?::jsonb, ?::jsonb)
            """, slug, actor, reason, toJson(previous), toJson(resulting));
    }

    private String toJson(Object value) {
        return value == null ? null : json.writeValueAsString(value);
    }
}
