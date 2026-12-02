package com.kuberangold.palace.catalog;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Read-only catalog for the storefront. Only published products are visible. */
@RestController
@RequestMapping("/catalog")
class PublicCatalogController {
    private final CatalogService catalog;

    PublicCatalogController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/categories")
    List<Category> categories() {
        return catalog.categories();
    }

    @GetMapping("/products")
    List<PublicProduct> searchProducts(@RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "") String category, @RequestParam(defaultValue = "") String metal) {
        return catalog.searchPublishedProducts(q, category, metal);
    }

    @GetMapping("/products/{slug}")
    PublicProduct product(@PathVariable String slug) {
        return catalog.publishedProduct(slug);
    }

    @GetMapping("/collections")
    List<ProductCollection> collections() {
        return catalog.publishedCollections();
    }

    @GetMapping("/collections/{slug}")
    ProductCollection collection(@PathVariable String slug) {
        return catalog.publishedCollection(slug);
    }
}
