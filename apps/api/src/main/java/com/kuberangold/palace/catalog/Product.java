package com.kuberangold.palace.catalog;

import java.util.List;

/** A product as staff see it, with status, revision and all variants. */
public record Product(String slug, String category, String status, int revision, ProductDetails details, List<Variant> variants) {}
