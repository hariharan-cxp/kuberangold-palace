package com.kuberangold.palace.shipping;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Seeds synthetic delivery rates for local review when PALACE_SYNTHETIC_DELIVERY_PINS_ENABLED=true and
 * no rules exist: 560001 free, 600001 at ₹150, 110001 inactive, and no '*' rule. Never runs in production.
 */
@Component
class SyntheticDeliveryPinSeed implements ApplicationRunner {
    private final DeliveryService delivery;
    private final JdbcTemplate db;
    private final Environment environment;
    private final boolean enabled;

    SyntheticDeliveryPinSeed(DeliveryService delivery, JdbcTemplate db, Environment environment,
            @Value("${PALACE_SYNTHETIC_DELIVERY_PINS_ENABLED:false}") boolean enabled) {
        this.delivery = delivery;
        this.db = db;
        this.environment = environment;
        this.enabled = enabled;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!enabled) return;
        if (environment.acceptsProfiles(Profiles.of("production", "prod"))) {
            throw new IllegalStateException("Synthetic delivery PIN codes are not allowed in production.");
        }
        if (db.queryForObject("select count(*) from palace.delivery_pin", Integer.class) > 0) return;
        String reason = "Synthetic local review rate";
        delivery.save("560001", "0", true, reason, 0, "local-seed");
        delivery.save("600001", "150", true, reason, 0, "local-seed");
        delivery.save("110001", "150", false, reason, 0, "local-seed");
    }
}
