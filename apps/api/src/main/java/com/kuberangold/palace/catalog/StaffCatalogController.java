package com.kuberangold.palace.catalog;

import com.kuberangold.palace.staff.StaffPermission;
import com.kuberangold.palace.staff.StaffSessionService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Staff catalog editing. Every request needs a staff bearer session. */
@RestController
@RequestMapping("/catalog/staff")
class StaffCatalogController {
    private final CatalogService catalog;
    private final StaffSessionService staff;

    StaffCatalogController(CatalogService catalog, StaffSessionService staff) {
        this.catalog = catalog;
        this.staff = staff;
    }

    @GetMapping("/products")
    List<Product> products(@RequestHeader(value = "Authorization", required = false) String authorization) {
        staff.requirePermission(authorization, StaffPermission.CATALOG_MANAGE);
        return catalog.allProducts();
    }

    @GetMapping("/products/{slug}")
    Product product(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String slug) {
        staff.requirePermission(authorization, StaffPermission.CATALOG_MANAGE);
        return catalog.product(slug);
    }

    @PutMapping("/products/{slug}")
    Product saveProduct(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String slug, @RequestBody ProductChange change) {
        String actor = staff.requirePermission(authorization, StaffPermission.CATALOG_MANAGE);
        return catalog.saveProduct(slug, change, actor);
    }

    @GetMapping("/products/{slug}/history")
    List<HistoryEntry> productHistory(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String slug) {
        staff.requirePermission(authorization, StaffPermission.CATALOG_MANAGE);
        return catalog.productHistory(slug);
    }

    @GetMapping("/categories")
    List<Category> categories(@RequestHeader(value = "Authorization", required = false) String authorization) {
        staff.requirePermission(authorization, StaffPermission.CATALOG_MANAGE);
        return catalog.allCategories();
    }

    @GetMapping("/categories/history")
    List<HistoryEntry> latestCategoryChanges(@RequestHeader(value = "Authorization", required = false) String authorization) {
        staff.requirePermission(authorization, StaffPermission.CATALOG_MANAGE);
        return catalog.latestCategoryChanges();
    }

    @GetMapping("/categories/{slug}/history")
    List<HistoryEntry> categoryHistory(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String slug) {
        staff.requirePermission(authorization, StaffPermission.CATALOG_MANAGE);
        return catalog.categoryHistory(slug);
    }

    @PutMapping("/categories/{slug}")
    Category saveCategory(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String slug, @RequestBody Category category) {
        String actor = staff.requirePermission(authorization, StaffPermission.CATALOG_MANAGE);
        return catalog.saveCategory(slug, category, actor);
    }

    @GetMapping("/collections")
    List<ProductCollection> collections(@RequestHeader(value = "Authorization", required = false) String authorization) {
        staff.requirePermission(authorization, StaffPermission.CATALOG_MANAGE);
        return catalog.allCollections();
    }

    @PutMapping("/collections/{slug}")
    ProductCollection saveCollection(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String slug, @RequestBody ProductCollection collection) {
        String actor = staff.requirePermission(authorization, StaffPermission.CATALOG_MANAGE);
        return catalog.saveCollection(slug, collection, actor);
    }
}
