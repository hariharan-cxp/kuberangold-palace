package com.kuberangold.palace.shipping;

import java.time.Instant;

/** A staff-managed delivery rule for one PIN code, or '*' for all other PIN codes. */
public record DeliveryPin(String pin, String fee, boolean active, int version, String updatedBy, Instant updatedAt) {}
