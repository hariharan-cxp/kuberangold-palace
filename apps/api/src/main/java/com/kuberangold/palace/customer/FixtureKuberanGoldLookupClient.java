package com.kuberangold.palace.customer;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

/**
 * Synthetic KuberanGold answers for local review, chosen by the mobile number's last digit:
 * 1 active and wallet-eligible, 2 inactive, 3 unavailable, 4 a shared ID (the second Palace customer
 * ending in 4 conflicts), anything else no match. Never used in production.
 */
final class FixtureKuberanGoldLookupClient implements KuberanGoldLookupClient {
    static final UUID SHARED_CUSTOMER_ID = UUID.nameUUIDFromBytes("kuberangold-fixture:shared".getBytes(StandardCharsets.UTF_8));

    @Override
    public LookupResult lookup(String mobile, UUID palaceCustomerId) {
        UUID own = UUID.nameUUIDFromBytes(("kuberangold-fixture:" + mobile).getBytes(StandardCharsets.UTF_8));
        return switch (mobile.charAt(mobile.length() - 1)) {
            case '1' -> new LookupResult(true, own, true, true);
            case '2' -> new LookupResult(true, own, false, false);
            case '3' -> throw new LookupUnavailableException("fixture_timeout");
            case '4' -> new LookupResult(true, SHARED_CUSTOMER_ID, true, true);
            default -> LookupResult.NO_MATCH;
        };
    }
}
