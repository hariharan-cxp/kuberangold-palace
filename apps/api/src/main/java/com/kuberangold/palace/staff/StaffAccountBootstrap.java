package com.kuberangold.palace.staff;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/**
 * Creates an Admin from PALACE_STAFF_EMAIL and PALACE_STAFF_PASSWORD when that email is new. An existing
 * account is never changed, so restarts are safe; a new email is how someone with server access recovers
 * when every Admin is locked out.
 */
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
                    || password.length() < StaffSessionService.MIN_PASSWORD || password.getBytes(StandardCharsets.UTF_8).length > 72) {
                throw new IllegalArgumentException("Set a valid Palace staff email and a password of at least 14 characters and at most 72 UTF-8 bytes.");
            }
            // Insert only when the email is new; "on conflict do nothing" would still use up a KP-STF number on every restart.
            if (Boolean.TRUE.equals(db.queryForObject("select exists (select 1 from palace.staff where email = ?)", Boolean.class, normalizedEmail))) return;
            int created = db.update("""
                insert into palace.staff (email, password_hash, full_name, role_id, created_by)
                values (?, ?, 'Admin', (select id from palace.staff_role where is_admin), 'server bootstrap')
                on conflict (email) do nothing
                """, normalizedEmail, new BCryptPasswordEncoder(12).encode(password));
            if (created == 1) {
                db.update("insert into palace.staff_event (staff_email, type, detail, actor) values (?, 'created', 'Admin', 'server bootstrap')",
                    normalizedEmail);
            }
        };
    }
}
