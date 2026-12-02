package com.kuberangold.palace.stock;

import java.time.Instant;

/** One SKU's current stock as staff see it on the Stock page. */
public record StockLevel(String sku, String productSlug, String productName, String size, String productStatus, int stock, Instant lastMovementAt) {}
