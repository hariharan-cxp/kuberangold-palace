package com.kuberangold.palace.catalog;

/** A sellable SKU as staff see it, including stock on hand. */
public record Variant(String sku, int stock, String price, VariantDetails details) {}
