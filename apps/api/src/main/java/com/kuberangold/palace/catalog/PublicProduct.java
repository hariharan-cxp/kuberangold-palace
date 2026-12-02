package com.kuberangold.palace.catalog;

import java.util.List;

/** A published product as customers see it. */
public record PublicProduct(String slug, String category, ProductDetails details, List<PublicVariant> variants) {
    static PublicProduct from(Product product) {
        return new PublicProduct(product.slug(), product.category(), product.details(),
            product.variants().stream().map(variant ->
                new PublicVariant(variant.sku(), variant.stock() > 0, variant.price(), variant.details())).toList());
    }
}
