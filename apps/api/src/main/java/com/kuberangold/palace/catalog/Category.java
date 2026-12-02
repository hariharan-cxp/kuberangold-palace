package com.kuberangold.palace.catalog;

/**
 * A product category. Staff set its name, an optional storefront photo (with alt text), a display order (1 first; categories
 * without one follow, by name) and whether it is active. Inactive categories are hidden from the storefront.
 */
public record Category(String slug, String name, String image, String imageAlt, Integer position, boolean active) {}
