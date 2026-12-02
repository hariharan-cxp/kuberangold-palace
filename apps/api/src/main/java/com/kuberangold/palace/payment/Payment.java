package com.kuberangold.palace.payment;

import java.time.Instant;

/** A payment attempt as the customer sees it. instrument is a display label, such as "Visa •••• 1111". */
public record Payment(String reference, String orderNumber, String method, String status, String amount, String instrument,
        String failureReason, Instant createdAt, Instant settledAt, Instant holdUntil) {}
