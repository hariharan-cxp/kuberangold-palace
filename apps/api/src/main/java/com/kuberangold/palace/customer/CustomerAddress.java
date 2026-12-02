package com.kuberangold.palace.customer;

import java.util.UUID;

/** A saved delivery address owned by one Palace customer. */
public record CustomerAddress(UUID id, String fullName, String mobile, String line1, String line2, String landmark,
        String city, String state, String pin, boolean isDefault, String addressType) {}
