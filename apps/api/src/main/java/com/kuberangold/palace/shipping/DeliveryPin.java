package com.kuberangold.palace.shipping;

import java.time.Instant;

/**
 * A staff-managed delivery rule for one PIN code, or '*' for all other PIN codes. area is an optional place name;
 * orderCount counts orders placed to this PIN code (0 for '*'); updatedByName is the staff member's name when known.
 */
public record DeliveryPin(String pin, String fee, boolean active, int version, String updatedBy, Instant updatedAt, String area,
        long orderCount, String updatedByName) {}
