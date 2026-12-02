package com.kuberangold.palace.customer;

import java.util.UUID;

/** Used until a lookup mode is configured. Customers stay unchecked and Palace sign-in is unaffected. */
final class DisabledKuberanGoldLookupClient implements KuberanGoldLookupClient {
    @Override
    public LookupResult lookup(String mobile, UUID palaceCustomerId) {
        throw new LookupUnavailableException("lookup_disabled");
    }

    @Override
    public boolean enabled() {
        return false;
    }
}
