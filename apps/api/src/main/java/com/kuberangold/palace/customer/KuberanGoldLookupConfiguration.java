package com.kuberangold.palace.customer;

import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import tools.jackson.databind.ObjectMapper;

/** Chooses the lookup client from PALACE_KUBERANGOLD_LOOKUP_MODE: disabled (default), fixture or http. */
@Configuration
class KuberanGoldLookupConfiguration {
    @Bean
    KuberanGoldLookupClient kuberanGoldLookupClient(Environment environment, ObjectMapper json,
            @Value("${PALACE_KUBERANGOLD_LOOKUP_MODE:disabled}") String mode,
            @Value("${PALACE_KUBERANGOLD_LOOKUP_URL:}") String url,
            @Value("${PALACE_KUBERANGOLD_LOOKUP_SECRET:}") String secret) {
        boolean production = environment.acceptsProfiles(Profiles.of("production", "prod"));
        return switch (mode) {
            case "disabled" -> new DisabledKuberanGoldLookupClient();
            case "fixture" -> {
                if (production) throw new IllegalStateException("The synthetic KuberanGold lookup fixture is not allowed in production.");
                yield new FixtureKuberanGoldLookupClient();
            }
            case "http" -> {
                if (url.isBlank() || secret.length() < 32) {
                    throw new IllegalStateException("Set PALACE_KUBERANGOLD_LOOKUP_URL and a PALACE_KUBERANGOLD_LOOKUP_SECRET of at least 32 characters.");
                }
                yield new HttpKuberanGoldLookupClient(URI.create(url), secret, json);
            }
            default -> throw new IllegalStateException("PALACE_KUBERANGOLD_LOOKUP_MODE must be disabled, fixture or http.");
        };
    }
}
