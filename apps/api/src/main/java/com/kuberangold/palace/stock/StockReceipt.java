package com.kuberangold.palace.stock;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** A goods received note. Saved receipts are read-only; unit costs are null for staff without vendors.cost.view. */
public record StockReceipt(String reference, String vendorReference, String vendorName, String supplierReference, LocalDate receivedOn,
        String notes, int totalQuantity, String totalCost, String createdBy, Instant createdAt, List<Line> lines, String createdByName) {
    public record Line(String sku, String productName, String size, int quantity, String unitCost) {}
}
