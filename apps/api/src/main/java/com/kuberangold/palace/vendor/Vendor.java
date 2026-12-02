package com.kuberangold.palace.vendor;

import java.time.Instant;
import java.util.UUID;

/** A supplier Palace buys stock from. */
public record Vendor(UUID id, String reference, String name, String gstin, String contactPerson, String phone, String email,
        String city, String notes, boolean active, int version, int receiptCount, String updatedBy, Instant updatedAt) {}
