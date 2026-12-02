package com.kuberangold.palace.customer;

import com.kuberangold.palace.catalog.CatalogService;
import com.kuberangold.palace.catalog.PublicProduct;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Saved designs (products) for one customer. Archived products stay listed as no longer available. */
@Service
class WishlistService {
    static final int MAX_ITEMS = 100;
    private final JdbcTemplate db;
    private final CatalogService catalog;

    WishlistService(JdbcTemplate db, CatalogService catalog) {
        this.db = db;
        this.catalog = catalog;
    }

    /** product is null when the design is no longer published. */
    record WishlistItem(String slug, String name, PublicProduct product) {}

    List<WishlistItem> list(UUID customerId) {
        return db.query("""
            select p.slug, p.details->>'name', p.status from palace.wishlist_item w join palace.product p on p.slug = w.product_slug
            where w.customer_id = ? order by w.added_at desc
            """, (rs, i) -> new String[] {rs.getString(1), rs.getString(2), rs.getString(3)}, customerId).stream()
            .map(row -> new WishlistItem(row[0], row[1], "published".equals(row[2]) ? catalog.publishedProduct(row[0]) : null))
            .toList();
    }

    List<String> slugs(UUID customerId) {
        return db.queryForList("select product_slug from palace.wishlist_item where customer_id = ? order by added_at desc",
            String.class, customerId);
    }

    void add(UUID customerId, String slug) {
        catalog.publishedProduct(slug);
        Integer count = db.queryForObject("select count(*) from palace.wishlist_item where customer_id = ?", Integer.class, customerId);
        if (count >= MAX_ITEMS) throw new ResponseStatusException(HttpStatus.CONFLICT, "Your wishlist is full. Remove a design first.");
        db.update("insert into palace.wishlist_item (customer_id, product_slug) values (?, ?) on conflict do nothing", customerId, slug);
    }

    void remove(UUID customerId, String slug) {
        db.update("delete from palace.wishlist_item where customer_id = ? and product_slug = ?", customerId, slug);
    }
}
