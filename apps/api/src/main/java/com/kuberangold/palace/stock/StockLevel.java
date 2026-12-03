package com.kuberangold.palace.stock;

import java.time.Instant;

/**
 * One SKU's current stock as staff see it on the Stock page: the product's main photo, its low-stock level (Low at or below it),
 * and the unit cost from the latest receipt that gave one (null for staff without vendors.cost.view).
 */
public record StockLevel(String sku, String productSlug, String productName, String size, String productStatus, int stock, Instant lastMovementAt,
        String image, int lowStockAt, String lastUnitCost) {}
