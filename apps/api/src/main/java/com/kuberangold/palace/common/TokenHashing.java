package com.kuberangold.palace.common;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

/** Session tokens are random, returned to the client once, and stored only as SHA-256 hashes. */
public final class TokenHashing {
    private static final String BEARER_PATTERN = "Bearer [a-f0-9.-]{73}";

    private TokenHashing() {}

    public static String newSessionToken() {
        return UUID.randomUUID() + "." + UUID.randomUUID();
    }

    /** Returns the raw token from an Authorization header, or null when the header is missing or malformed. */
    public static String bearerToken(String authorization) {
        return authorization != null && authorization.matches(BEARER_PATTERN) ? authorization.substring(7) : null;
    }

    public static String sha256Hex(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }
}
