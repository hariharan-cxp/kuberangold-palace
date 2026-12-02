package com.kuberangold.palace.payment;

import java.time.Instant;
import java.time.LocalDate;

/** One Manual payment in Staff → Payments. The customer's mobile is masked. */
public record ManualPaymentReview(String paymentReference, String orderNumber, String customerReference, String customerName, String customerMobile,
        String orderAmount, String amountEntered, String utr, LocalDate paidOn, String paidFrom, Instant submittedAt, boolean overdue,
        String decision, String decidedBy, Instant decidedAt, String decisionReason, String amountReceived) {}
