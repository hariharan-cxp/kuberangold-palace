package com.kuberangold.palace.catalog;

/** A SKU as customers see it: availability instead of stock count. */
public record PublicVariant(String sku, boolean available, String price, VariantDetails details) {}
