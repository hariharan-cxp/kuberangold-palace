package com.kuberangold.palace.bag;

/**
 * One bag line priced at the current SKU price. status is ok, price_changed, quantity_reduced,
 * out_of_stock or unavailable; the last two are excluded from the total and block checkout.
 */
public record BagLine(String sku, String productSlug, String name, String size, String image, String imageAlt,
        String unitPrice, String addedUnitPrice, int quantity, int maxQuantity, String lineTotal, String status) {
    boolean purchasable() {
        return !"out_of_stock".equals(status) && !"unavailable".equals(status);
    }
}
