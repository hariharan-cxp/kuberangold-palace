package com.kuberangold.palace.checkout;

import com.kuberangold.palace.customer.CustomerAddress;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * A versioned, server-priced INR quote. Amounts are exact decimal strings. changes lists what differs
 * from the previous quote the customer saw, so the new total is accepted knowingly.
 */
public record CheckoutQuote(UUID id, int version, CustomerAddress address, List<Line> lines, String itemTotal,
        String deliveryFee, String taxTotal, boolean pricesIncludeTax, String amountPayable, Instant expiresAt, List<String> changes) {
    public record Line(String sku, String productSlug, String name, String size, String unitPrice, int quantity, String lineTotal) {}
}
