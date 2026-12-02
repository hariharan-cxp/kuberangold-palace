package com.kuberangold.palace.catalog;

/** Size, purity, weight and optional price breakdown for one SKU. */
public record VariantDetails(String size, String purity, String weight, String metalCharge,
        String makingCharge, String stoneCharge, String tax) {}
