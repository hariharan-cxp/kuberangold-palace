package com.kuberangold.palace.payment;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

/**
 * The local test gateway: on only with PALACE_TEST_GATEWAY_ENABLED=true and never in production. Its callbacks
 * are signed with HMAC-SHA256 like a real gateway's webhooks. Without PALACE_TEST_GATEWAY_SECRET a random secret
 * is made at start-up, so callbacks only verify while that API process runs.
 */
@Component
class TestGatewaySettings {
    private final boolean enabled;
    private final byte[] secret;

    TestGatewaySettings(Environment environment, @Value("${PALACE_TEST_GATEWAY_ENABLED:false}") boolean enabled,
            @Value("${PALACE_TEST_GATEWAY_SECRET:}") String secret) {
        if (enabled && environment.acceptsProfiles(Profiles.of("production", "prod"))) {
            throw new IllegalStateException("The test payment gateway is not allowed in production.");
        }
        this.enabled = enabled;
        if (secret.isBlank()) {
            byte[] random = new byte[32];
            new SecureRandom().nextBytes(random);
            this.secret = random;
        } else {
            this.secret = secret.getBytes(StandardCharsets.UTF_8);
        }
    }

    boolean enabled() {
        return enabled;
    }

    String sign(String body) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException | InvalidKeyException exception) {
            throw new IllegalStateException(exception);
        }
    }

    boolean verify(String body, String signature) {
        if (signature == null || body == null) return false;
        return MessageDigest.isEqual(sign(body).getBytes(StandardCharsets.UTF_8), signature.getBytes(StandardCharsets.UTF_8));
    }
}
