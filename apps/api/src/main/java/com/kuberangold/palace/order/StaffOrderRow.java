package com.kuberangold.palace.order;

import java.time.Instant;

/** One order in Staff → Orders. The customer's mobile is masked. */
public record StaffOrderRow(String number, String status, Instant placedAt, String customerReference, String customerName, String customerMobile,
        String amountPayable, int itemCount, String paymentMethod, Instant releasedAt, boolean refundNeeded,
        String fulfilmentStatus, boolean delayed) {}
