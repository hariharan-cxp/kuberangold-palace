package com.kuberangold.palace.catalog;

import com.kuberangold.palace.catalog.StorefrontSummary.CategorySummary;
import com.kuberangold.palace.catalog.StorefrontSummary.CollectionSummary;
import com.kuberangold.palace.catalog.StorefrontSummary.HomepageRow;
import com.kuberangold.palace.catalog.StorefrontSummary.ProductCard;
import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** Builds the storefront summary (header menus and homepage) from published catalog data only. */
@Service
class StorefrontSummaryService {
    /** Products shown in one homepage row. */
    static final int ROW_SIZE = 8;

    /** A published product that has at least one SKU, so it has a price. */
    private static final String SELLABLE = "(p.status = 'published' and exists (select 1 from palace.variant v where v.product_slug = p.slug))";

    private final JdbcTemplate db;

    StorefrontSummaryService(JdbcTemplate db) {
        this.db = db;
    }

    StorefrontSummary summary() {
        return new StorefrontSummary(categories(), metals(), collections(), homepage());
    }

    private List<CategorySummary> categories() {
        return db.query("""
            select c.slug, c.name, count(p.slug),
                array_remove(array_agg(distinct nullif(p.details->>'metal', '')), null),
                cover.url, cover.alt
            from palace.category c
            join palace.product p on p.category = c.slug and %1$s
            left join lateral (
                select p2.details->'media'->0->>'url' url, p2.details->'media'->0->>'alt' alt
                from palace.product p2
                where p2.category = c.slug and p2.status = 'published' and p2.details->'media'->0->>'url' is not null
                order by p2.details->>'name', p2.slug limit 1) cover on true
            group by c.slug, c.name, cover.url, cover.alt
            order by c.name
            """.formatted(SELLABLE), (rs, i) -> new CategorySummary(rs.getString(1), rs.getString(2), rs.getInt(3), strings(rs.getArray(4)),
                rs.getString(5) == null ? null : new Media(rs.getString(5), rs.getString(6))));
    }

    private List<String> metals() {
        return db.queryForList("""
            select distinct p.details->>'metal' from palace.product p
            where %s and coalesce(p.details->>'metal', '') <> '' order by 1
            """.formatted(SELLABLE), String.class);
    }

    /** Active collections with a published product: homepage ones first by position, then the rest by name. */
    private List<CollectionSummary> collections() {
        return db.query("""
            select c.slug, c.name, c.image, c.image_alt, count(*)
            from palace.collection c
            join palace.collection_product cp on cp.collection_slug = c.slug
            join palace.product p on p.slug = cp.product_slug and %s
            where c.active
            group by c.slug, c.name, c.image, c.image_alt, c.homepage_position
            order by c.homepage_position nulls last, c.name, c.slug
            """.formatted(SELLABLE), (rs, i) -> new CollectionSummary(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getInt(5)));
    }

    private List<HomepageRow> homepage() {
        List<String[]> rows = db.query("""
            select c.slug, c.name from palace.collection c
            where c.active and c.homepage_position is not null and exists (
                select 1 from palace.collection_product cp join palace.product p on p.slug = cp.product_slug
                where cp.collection_slug = c.slug and %s)
            order by c.homepage_position, c.name, c.slug
            """.formatted(SELLABLE), (rs, i) -> new String[] {rs.getString(1), rs.getString(2)});
        return rows.stream().map(row -> new HomepageRow(row[0], row[1], cards(row[0]))).toList();
    }

    /** A collection's first published products, in the collection's order. */
    private List<ProductCard> cards(String collection) {
        return db.query("""
            select p.slug, p.details->>'name', p.category, p.details->>'metal',
                p.details->'media'->0->>'url', p.details->'media'->0->>'alt',
                (select min(v.price) from palace.variant v where v.product_slug = p.slug)::text,
                exists (select 1 from palace.variant v where v.product_slug = p.slug and v.stock > 0)
            from palace.collection_product cp join palace.product p on p.slug = cp.product_slug
            where cp.collection_slug = ? and %s
            order by cp.position limit ?
            """.formatted(SELLABLE), (rs, i) -> card(rs), collection, ROW_SIZE);
    }

    private static ProductCard card(ResultSet rs) throws SQLException {
        Media image = rs.getString(5) == null ? null : new Media(rs.getString(5), rs.getString(6));
        return new ProductCard(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), image, rs.getString(7), rs.getBoolean(8));
    }

    private static List<String> strings(Array array) throws SQLException {
        return array == null ? List.of() : Arrays.stream((Object[]) array.getArray()).map(String::valueOf).sorted().toList();
    }
}
