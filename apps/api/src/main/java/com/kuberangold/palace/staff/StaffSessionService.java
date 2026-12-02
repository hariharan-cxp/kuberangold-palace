package com.kuberangold.palace.staff;

import com.kuberangold.palace.common.TokenHashing;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Staff email and password sign-in with eight-hour bearer sessions. */
@Service
public class StaffSessionService {
    private final JdbcTemplate db;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(12);
    /** Compared against when the email is unknown, so response time does not reveal which emails exist. */
    private final String fallbackHash = passwords.encode(UUID.randomUUID().toString());

    StaffSessionService(JdbcTemplate db) {
        this.db = db;
    }

    /** Returns a new session token, or throws 401 for unknown or invalid credentials. */
    public String signIn(String rawEmail, String password) {
        String email = rawEmail == null ? "" : rawEmail.strip().toLowerCase(Locale.ROOT);
        if (email.length() > 254 || password == null || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw denied();
        }
        var hashes = db.queryForList("select password_hash from palace.staff where email = ?", String.class, email);
        if (!passwords.matches(password, hashes.isEmpty() ? fallbackHash : hashes.getFirst()) || hashes.isEmpty()) {
            throw denied();
        }
        String token = TokenHashing.newSessionToken();
        db.update("delete from palace.staff_session where expires_at <= now()");
        db.update("insert into palace.staff_session values (?, ?, now() + interval '8 hours')", TokenHashing.sha256Hex(token), email);
        return token;
    }

    public void signOut(String authorization) {
        requireStaff(authorization);
        db.update("delete from palace.staff_session where token_hash = ?", tokenHash(authorization));
    }

    /** Returns the signed-in staff email for a bearer Authorization header, or throws 401. */
    public String requireStaff(String authorization) {
        return db.queryForList("""
            select email from palace.staff_session where token_hash = ? and expires_at > now()
            """, String.class, tokenHash(authorization)).stream().findFirst().orElseThrow(StaffSessionService::denied);
    }

    private static String tokenHash(String authorization) {
        String token = TokenHashing.bearerToken(authorization);
        if (token == null) throw denied();
        return TokenHashing.sha256Hex(token);
    }

    private static ResponseStatusException denied() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials or expired staff session.");
    }
}
