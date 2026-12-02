package com.kuberangold.palace.customer;

import java.util.UUID;

/**
 * Server-to-server lookup of a KuberanGold customer by a mobile number Palace has already verified.
 * KuberanGold returns only the stable customer ID and eligibility, never names, KYC or balances.
 */
public interface KuberanGoldLookupClient {
    /** The answer for one mobile number. A no-match result has a null customerId. */
    record LookupResult(boolean matched, UUID customerId, boolean active, boolean walletPaymentsEligible) {
        static final LookupResult NO_MATCH = new LookupResult(false, null, false, false);
    }

    /** Thrown for timeouts, server errors and rejected credentials, which Palace retries later. */
    final class LookupUnavailableException extends RuntimeException {
        public LookupUnavailableException(String reason) {
            super(reason);
        }
    }

    LookupResult lookup(String mobile, UUID palaceCustomerId);

    /** False when linking is turned off, so Palace leaves customers unchecked instead of recording failures. */
    default boolean enabled() {
        return true;
    }
}
