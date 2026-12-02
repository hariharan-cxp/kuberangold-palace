package com.kuberangold.palace.payment;

import java.time.Instant;

/**
 * Money going back to a customer (KP-REF), always to the method the order was paid with. instrument is the
 * original payment's display label, for example "Visa •••• 1111".
 */
public record Refund(String reference, String paymentReference, String paymentMethod, String instrument, String amount, String destination, String status,
        String source, String reason, String providerReference, String failureReason, int attempts, Instant createdAt, Instant settledAt,
        String orderNumber, String returnReference) {}
