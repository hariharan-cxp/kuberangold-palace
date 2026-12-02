package com.kuberangold.palace.catalog;

import java.util.List;

/** An editorial collection of products in display order. */
public record ProductCollection(String slug, String name, String image, String imageAlt, List<String> products) {}
