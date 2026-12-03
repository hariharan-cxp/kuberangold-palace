package com.kuberangold.palace.order;

import java.time.Instant;

/**
 * One order in Staff → Orders. The customer's mobile is masked. image is the first item's photo; the money fields and
 * shipPin/shipState are for the CSV export.
 */
public record StaffOrderRow(String number, String status, Instant placedAt, String customerReference, String customerName, String customerMobile,
        String amountPayable, int itemCount, String paymentMethod, Instant releasedAt, boolean refundNeeded,
        String fulfilmentStatus, boolean delayed, String image, String itemTotal, String deliveryFee, String taxTotal, String shipPin,
        String shipState, String invoiceNumber) {}
