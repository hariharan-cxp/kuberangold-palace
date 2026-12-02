package com.kuberangold.palace.catalog;

import java.util.List;

/**
 * An editorial collection of products in display order. An inactive collection is hidden from the storefront.
 * homepagePosition: its product row's place on the storefront homepage (1 = first), or null when it has no homepage row.
 */
public record ProductCollection(String slug, String name, String image, String imageAlt, List<String> products, Boolean active,
        Integer homepagePosition) {
    public ProductCollection {
        if (active == null) active = true;
    }
}
