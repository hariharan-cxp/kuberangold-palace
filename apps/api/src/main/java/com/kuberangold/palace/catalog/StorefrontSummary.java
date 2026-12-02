package com.kuberangold.palace.catalog;

import java.util.List;

/**
 * Everything the storefront header and homepage need in one response. Only published products count: a category, metal
 * or collection without a published product is left out, so every storefront link opens a page with something in it.
 */
public record StorefrontSummary(List<CategorySummary> categories, List<String> metals, List<CollectionSummary> collections,
        List<HomepageRow> homepage, List<PriceBand> priceBands) {

    /** A price band (by each design's lowest SKU price) and how many designs fall in it; only bands with designs are listed. */
    public record PriceBand(String key, int products) {}

    /** A category with its published product count, the metals it has products in, and a cover photo (null when none). */
    /** The cover is the staff-set category photo, else the first product photo; position is the staff display order (null = unset). */
    public record CategorySummary(String slug, String name, int products, List<String> metals, Media cover, Integer position) {}

    /** An active collection with at least one published product. */
    public record CollectionSummary(String slug, String name, String image, String imageAlt, int products) {}

    /** A collection's product row on the homepage, in homepage position order, with up to eight products. */
    public record HomepageRow(String slug, String name, List<ProductCard> products) {}

    /** A published product as a card: its first photo and its lowest SKU price. */
    public record ProductCard(String slug, String name, String category, String metal, Media image, String price, boolean available) {}
}
