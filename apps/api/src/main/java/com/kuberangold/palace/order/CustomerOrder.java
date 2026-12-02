package com.kuberangold.palace.order;

import com.kuberangold.palace.customer.CustomerAddress;
import java.time.Instant;
import java.util.List;

/**
 * An order as its customer sees it. reservedUntil is when the stock hold ends if payment hasn't completed;
 * null once the order is paid, under review or released.
 */
public record CustomerOrder(String number, String status, Instant placedAt, Instant reservedUntil, String itemTotal, String deliveryFee,
        String taxTotal, boolean pricesIncludeTax, String amountPayable, CustomerAddress shippingAddress, CustomerAddress billingAddress,
        List<Line> lines, List<Event> events, Instant releasedAt, String fulfilmentStatus, Shipment shipment, String invoiceNumber,
        Instant deliveredAt, boolean hasUpdate, boolean cancellable, Instant returnUntil, java.util.Map<String, Integer> returnable,
        List<com.kuberangold.palace.payment.Refund> refunds, List<ReturnService.OrderReturn> returns, Instant cancelledAt) {
    public record Line(String sku, String productSlug, String name, String size, String image, String unitPrice, int quantity, String lineTotal) {}
    public record Event(String type, String detail, Instant createdAt) {}
    public record Shipment(String reference, String carrier, String trackingNumber, String trackingUrl, java.time.LocalDate expectedBy, Instant dispatchedAt) {}
}
