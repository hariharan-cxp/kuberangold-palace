package com.kuberangold.palace.shipping;

/**
 * Staff's "Check a PIN code": what a customer delivering to pin gets and which rule decides it.
 * decidedBy: listed (its own active rule), blocked (its own rule, inactive), fallback (the active '*' rule),
 * none (not listed and no active '*' rule). fee is null when not serviceable. orderCount counts orders placed to this PIN code.
 */
public record PinLookup(String pin, boolean serviceable, String fee, String decidedBy, String area, long orderCount, String freeDeliveryAbove) {}
