package com.kuberangold.palace.shipping;

import java.time.Instant;

/** One append-only history entry for a delivery PIN code. */
public record DeliveryPinEvent(String eventType, String previousFee, String fee, boolean active, String reason,
        String staffEmail, Instant occurredAt) {}
