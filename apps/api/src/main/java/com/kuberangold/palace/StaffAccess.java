package com.kuberangold.palace;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/staff-api/session")
public class StaffAccess {
    private final JdbcTemplate db;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(12);
    private final String fallbackHash = passwords.encode(UUID.randomUUID().toString());

    StaffAccess(JdbcTemplate db) {
        this.db = db;
    }

    record Credentials(String email, String password) {}
    record Session(String token) {}

    @PostMapping
    Session login(@RequestBody Credentials credentials) {
        String email = credentials.email() == null ? "" : credentials.email().strip().toLowerCase(Locale.ROOT);
        String password = credentials.password();
        if (email.length() > 254 || password == null || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw denied();
        }
        var hashes = db.queryForList("select password_hash from palace.staff where email = ?", String.class, email);
        if (!passwords.matches(password, hashes.isEmpty() ? fallbackHash : hashes.getFirst()) || hashes.isEmpty()) {
            throw denied();
        }
        String token = UUID.randomUUID() + "." + UUID.randomUUID();
        db.update("delete from palace.staff_session where expires_at <= now()");
        db.update("insert into palace.staff_session values (?, ?, now() + interval '8 hours')", hash(token), email);
        return new Session(token);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        requireStaff(authorization);
        db.update("delete from palace.staff_session where token_hash = ?", tokenHash(authorization));
    }

    String requireStaff(String authorization) {
        return db.queryForList("""
            select email from palace.staff_session where token_hash = ? and expires_at > now()
            """, String.class, tokenHash(authorization)).stream().findFirst().orElseThrow(StaffAccess::denied);
    }

    private static String tokenHash(String authorization) {
        if (authorization == null || !authorization.matches("Bearer [a-f0-9.-]{73}")) throw denied();
        return hash(authorization.substring(7));
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private static ResponseStatusException denied() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials or expired staff session.");
    }

    @Configuration
    static class Bootstrap {
        @Bean
        ApplicationRunner bootstrapStaff(JdbcTemplate db,
                @Value("${PALACE_STAFF_EMAIL:}") String email,
                @Value("${PALACE_STAFF_PASSWORD:}") String password) {
            return args -> {
                if (email.isBlank() && password.isBlank()) return;
                String normalizedEmail = email.strip().toLowerCase(Locale.ROOT);
                if (!normalizedEmail.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+") || normalizedEmail.length() > 254
                        || password.length() < 14 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
                    throw new IllegalArgumentException("Set a valid Palace staff email and a password of at least 14 characters and at most 72 UTF-8 bytes.");
                }
                db.update("insert into palace.staff values (?, ?) on conflict (email) do nothing",
                    normalizedEmail, new BCryptPasswordEncoder(12).encode(password));
            };
        }
    }
}
