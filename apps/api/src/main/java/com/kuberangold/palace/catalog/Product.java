package com.kuberangold.palace.catalog;

import java.util.List;

/**
 * A product as staff see it, with status, revision and all variants. lowStockAt is the product's low-stock level: a size is
 * Low when its stock is at or below it (0 turns the warning off). Left out of a save, it stays as it was (2 for a new product).
 */
public record Product(String slug, String category, String status, int revision, ProductDetails details, List<Variant> variants, Integer lowStockAt) {}
