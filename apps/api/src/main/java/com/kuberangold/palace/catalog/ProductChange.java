package com.kuberangold.palace.catalog;

/** A staff product save request with the reason recorded in the catalog activity log. */
public record ProductChange(Product product, String reason) {}
