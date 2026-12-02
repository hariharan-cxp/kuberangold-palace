package com.kuberangold.palace.catalog;

import java.util.List;

/** An editorial collection of products in display order. An inactive collection is hidden from the storefront. */
public record ProductCollection(String slug, String name, String image, String imageAlt, List<String> products, Boolean active) {
    public ProductCollection {
        if (active == null) active = true;
    }
}
