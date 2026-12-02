package com.kuberangold.palace.shipping;

/**
 * The single serviceability answer used by product pages, the bag and checkout. fee is null when the
 * PIN code is not serviceable. ruleVersion identifies the rule and its version, so a quote can tell
 * when the fee rule behind it changed.
 */
public record DeliveryCheck(String pin, boolean serviceable, String fee, String ruleVersion) {}
