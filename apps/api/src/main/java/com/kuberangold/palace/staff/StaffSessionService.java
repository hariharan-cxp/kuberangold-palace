package com.kuberangold.palace.staff;

import com.kuberangold.palace.common.TokenHashing;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Staff email and password sign-in with eight-hour bearer sessions, and the permission check every staff
 * endpoint uses. Deactivated staff cannot sign in. Staff with a temporary password can only change it.
 */
@Service
public class StaffSessionService {
    static final int MIN_PASSWORD = 14;
    private final JdbcTemplate db;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(12);
    /** Compared against when the email is unknown, so response time does not reveal which emails exist. */
    private final String fallbackHash = passwords.encode(UUID.randomUUID().toString());

    StaffSessionService(JdbcTemplate db) {
        this.db = db;
    }

    /** Returns a new session token, or throws 401 for unknown, deactivated or invalid credentials. */
    public String signIn(String rawEmail, String password) {
        String email = rawEmail == null ? "" : rawEmail.strip().toLowerCase(Locale.ROOT);
        if (email.length() > 254 || password == null || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw denied();
        }
        var hashes = db.queryForList("select password_hash from palace.staff where email = ? and active", String.class, email);
        if (!passwords.matches(password, hashes.isEmpty() ? fallbackHash : hashes.getFirst()) || hashes.isEmpty()) {
            throw denied();
        }
        String token = TokenHashing.newSessionToken();
        db.update("delete from palace.staff_session where expires_at <= now()");
        db.update("insert into palace.staff_session (token_hash, email, expires_at) values (?, ?, now() + interval '8 hours')", TokenHashing.sha256Hex(token), email);
        db.update("update palace.staff set last_signed_in_at = now() where email = ?", email);
        return token;
    }

    public void signOut(String authorization) {
        current(authorization);
        db.update("delete from palace.staff_session where token_hash = ?", tokenHash(authorization));
    }

    /** The signed-in, active staff member, even one who still has to replace a temporary password. */
    public StaffMember current(String authorization) {
        return db.query("""
            select s.email, s.reference, s.full_name, r.id, r.name, r.is_admin, r.permissions, s.must_change_password
            from palace.staff_session x join palace.staff s on s.email = x.email join palace.staff_role r on r.id = s.role_id
            where x.token_hash = ? and x.expires_at > now() and s.active
            """, (rs, i) -> new StaffMember(rs.getString(1), rs.getString(2), rs.getString(3), rs.getObject(4, UUID.class),
                rs.getString(5), rs.getBoolean(6), Set.copyOf(Arrays.asList((String[]) rs.getArray(7).getArray())), rs.getBoolean(8)),
            tokenHash(authorization)).stream().findFirst().orElseThrow(StaffSessionService::denied);
    }

    /** Any active staff member who has set their own password. Returns their email for audit records. */
    public String requireStaff(String authorization) {
        return ready(authorization).email();
    }

    /** Requires the permission (Admin always has it). Returns the staff email for audit records. */
    public String requirePermission(String authorization, StaffPermission permission) {
        StaffMember member = ready(authorization);
        if (!member.can(permission)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your role does not allow this. Ask an Admin for access.");
        }
        return member.email();
    }

    /** Requires at least one of the permissions; returns the staff member so callers can check finer rules. */
    public StaffMember requireAny(String authorization, StaffPermission... permissions) {
        StaffMember member = ready(authorization);
        for (StaffPermission permission : permissions) {
            if (member.can(permission)) return member;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your role does not allow this. Ask an Admin for access.");
    }

    public StaffMember requireMember(String authorization, StaffPermission permission) {
        StaffMember member = ready(authorization);
        if (!member.can(permission)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your role does not allow this. Ask an Admin for access.");
        }
        return member;
    }

    /** Replaces the signed-in staff member's password and ends their other sessions. */
    @Transactional
    public void changePassword(String authorization, String currentPassword, String newPassword) {
        StaffMember member = current(authorization);
        String hash = db.queryForObject("select password_hash from palace.staff where email = ?", String.class, member.email());
        if (currentPassword == null || !passwords.matches(currentPassword, hash)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Your current password is incorrect.");
        }
        validatePassword(newPassword);
        if (passwords.matches(newPassword, hash)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a password different from your current one.");
        }
        db.update("update palace.staff set password_hash = ?, must_change_password = false where email = ?",
            passwords.encode(newPassword), member.email());
        db.update("delete from palace.staff_session where email = ? and token_hash <> ?", member.email(), tokenHash(authorization));
        db.update("insert into palace.staff_event (staff_email, type, actor) values (?, 'password_changed', ?)", member.email(), member.email());
    }

    String hash(String password) {
        validatePassword(password);
        return passwords.encode(password);
    }

    static void validatePassword(String password) {
        if (password == null || password.length() < MIN_PASSWORD || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use a password of at least 14 characters.");
        }
    }

    /** Any active staff member who has set their own password. */
    StaffMember ready(String authorization) {
        StaffMember member = current(authorization);
        if (member.mustChangePassword()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Set a new password before continuing.");
        }
        return member;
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
