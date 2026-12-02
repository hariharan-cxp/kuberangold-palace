package com.kuberangold.palace.staff;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/** Creates the first staff account from PALACE_STAFF_EMAIL and PALACE_STAFF_PASSWORD when that email is new. */
@Configuration
class StaffAccountBootstrap {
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
