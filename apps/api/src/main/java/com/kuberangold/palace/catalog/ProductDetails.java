package com.kuberangold.palace.catalog;

import java.util.List;

/** Customer-facing product content stored as JSON on palace.product.details. */
public record ProductDetails(String name, String description, String metal, List<Media> media) {}
