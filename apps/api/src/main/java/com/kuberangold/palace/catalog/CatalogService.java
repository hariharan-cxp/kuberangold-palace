package com.kuberangold.palace.catalog;

import static com.kuberangold.palace.catalog.CatalogValidator.isSlug;
import static com.kuberangold.palace.catalog.CatalogValidator.isText;
import static com.kuberangold.palace.catalog.CatalogValidator.require;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Catalog rules: what customers may see, and how staff edits are checked, saved and audited. */
@Service
public class CatalogService {
    private final CatalogRepository repository;

    CatalogService(CatalogRepository repository) {
        this.repository = repository;
    }

    /** Active categories, for the storefront. */
    public List<Category> categories() {
        return repository.findCategories(true);
    }

    /** Every category, active or not, for the staff workspace. */
    public List<Category> allCategories() {
        return repository.findCategories(false);
    }

    /**
     * Creates or updates a category. A category can't be switched off while it has published products, so nothing published
     * is ever left in a hidden category.
     */
    @Transactional
    public Category saveCategory(String slug, Category submitted, String actor) {
        CatalogValidator.validateCategory(slug, submitted);
        boolean noPhoto = submitted.image() == null || submitted.image().isBlank();
        Category category = new Category(slug, submitted.name().strip(), noPhoto ? null : submitted.image().strip(),
            noPhoto ? null : submitted.imageAlt().strip(), submitted.position(), submitted.active());
        require(!repository.categoryNameTaken(slug, category.name()), "Another category is already called " + category.name() + ".");
        Category previous = repository.insertAndLockCategory(category);
        if (!category.active()) {
            int published = repository.countPublishedInCategory(slug);
            require(published == 0, category.name() + " has " + published + (published == 1 ? " published product" : " published products")
                + ". Move them to another category or unpublish them before switching it off.");
        }
        repository.updateCategory(category);
        repository.recordActivity(slug, actor, previous == null ? "Added category" : "Saved category", previous, category);
        return category;
    }

    public List<PublicProduct> searchPublishedProducts(String query, String category, String metal) {
        return repository.findPublishedProductSlugs(query.strip(), category, metal).stream()
            .map(repository::findProduct).filter(product -> "published".equals(product.status()))
            .map(PublicProduct::from).toList();
    }

    public PublicProduct publishedProduct(String slug) {
        Product product = repository.findProduct(slug);
        if (!"published".equals(product.status())) throw CatalogRepository.notFound();
        return PublicProduct.from(product);
    }

    /** Active collections that contain at least one published product, listing only their published products. */
    public List<ProductCollection> publishedCollections() {
        return listCollections(true);
    }

    public ProductCollection publishedCollection(String slug) {
        ProductCollection collection = repository.findCollection(slug, true);
        if (!collection.active() || collection.products().isEmpty()) throw CatalogRepository.notFound();
        return collection;
    }

    public List<Product> allProducts() {
        return repository.findAllProductSlugs().stream().map(repository::findProduct).toList();
    }

    public Product product(String slug) {
        return repository.findProduct(slug);
    }

    public List<ProductCollection> allCollections() {
        return listCollections(false);
    }

    @Transactional
    public Product saveProduct(String slug, ProductChange change, String actor) {
        Product product = change.product();
        require(product != null && slug.equals(product.slug()), "Product slug does not match.");
        CatalogValidator.validateProduct(product, allCategories().stream().map(Category::slug).collect(Collectors.toSet()));
        require(!"published".equals(product.status()) || categories().stream().anyMatch(c -> c.slug().equals(product.category())),
            "This product's category is switched off. Switch it on in Categories, or choose another category, to publish.");
        require(isText(change.reason(), 250), "Enter a reason for this change.");
        Product previous = null;
        try {
            if (product.revision() == 0) {
                repository.insertProduct(product);
            } else {
                Integer revision = repository.lockProductRevision(slug);
                if (revision == null || revision != product.revision()) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "This product changed. Reload it before saving.");
                }
                previous = repository.findProduct(slug);
                repository.updateProduct(product);
            }
            if (previous != null) {
                Set<String> submittedSkus = new HashSet<>();
                product.variants().forEach(variant -> submittedSkus.add(variant.sku()));
                require(previous.variants().stream().allMatch(variant -> submittedSkus.contains(variant.sku())),
                    "Existing SKUs must be retained. Use Stock to make a variant unavailable.");
            }
            int position = 0;
            for (Variant variant : product.variants()) {
                if (!repository.upsertVariant(slug, position++, variant)) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "A SKU is already in use.");
                }
            }
            repository.openStockHistory(slug, actor);
            Product saved = repository.findProduct(slug);
            repository.recordActivity(slug, actor, change.reason(), previous, saved);
            return saved;
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A product slug or SKU is already in use.");
        }
    }

    @Transactional
    public ProductCollection saveCollection(String slug, ProductCollection collection, String actor) {
        CatalogValidator.validateCollection(slug, collection);
        Set<String> selected = new HashSet<>();
        for (String product : collection.products()) {
            require(isSlug(product) && selected.add(product), "Select unique product slugs.");
            repository.findProduct(product);
        }
        repository.insertAndLockCollection(collection);
        ProductCollection previous = repository.findCollection(slug, false);
        repository.replaceCollection(collection);
        repository.recordActivity(slug, actor, "Saved collection", previous, collection);
        return collection;
    }

    private List<ProductCollection> listCollections(boolean publishedOnly) {
        return repository.findCollectionSlugs().stream()
            .map(slug -> repository.findCollection(slug, publishedOnly))
            .filter(collection -> !publishedOnly || (collection.active() && !collection.products().isEmpty())).toList();
    }
}
