package com.kuberangold.palace.order;

import java.time.Instant;
import java.util.List;

/** One order on My Orders. */
public record OrderSummary(String number, String status, Instant placedAt, Instant reservedUntil, String amountPayable, int itemCount, List<String> images,
        List<String> names, Instant releasedAt, String fulfilmentStatus, boolean hasUpdate) {}
