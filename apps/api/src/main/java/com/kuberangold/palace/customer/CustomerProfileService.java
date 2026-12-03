package com.kuberangold.palace.customer;

import com.kuberangold.palace.common.TokenHashing;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Password sign-in and the customer profile. Accounts are still created and recovered by mobile OTP;
 * a password is an optional faster way back in. Five wrong passwords lock password sign-in for
 * fifteen minutes (OTP sign-in still works). Setting a password when one exists needs a session
 * created by an OTP in the last ten minutes, so a stolen session cannot take over the account.
 */
@Service
public class CustomerProfileService {
    private static final int MAX_FAILURES = 5;
    private final JdbcTemplate db;
    private final CustomerSessionService sessions;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(12);
    /** Compared against for unknown identifiers so timing does not reveal which accounts exist. */
    private final String fallbackHash = passwords.encode(UUID.randomUUID().toString());

    CustomerProfileService(JdbcTemplate db, CustomerSessionService sessions) {
        this.db = db;
        this.sessions = sessions;
    }

    public record Profile(String mobile, String fullName, String email, boolean hasPassword, boolean profileComplete) {}
    public record SignedIn(String token, UUID customerId) {}

    private record Credentials(UUID id, String hash, int failures, Instant lockedUntil) {}

    Profile profile(UUID customerId) {
        return db.queryForObject("select mobile, full_name, email, password_hash is not null from palace.customer where id = ?",
            (rs, i) -> new Profile(rs.getString(1), rs.getString(2), rs.getString(3), rs.getBoolean(4),
                rs.getString(2) != null && rs.getString(3) != null), customerId);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public SignedIn signInWithPassword(String identifier, String password) {
        if (identifier == null || password == null || password.getBytes(StandardCharsets.UTF_8).length > 72) throw wrongCredentials();
        String value = identifier.strip();
        Credentials account;
        if (value.contains("@")) {
            account = find("lower(email) = lower(?)", value);
        } else {
            String mobile;
            try {
                mobile = CustomerOtpService.normalizeIndianMobile(value);
            } catch (ResponseStatusException exception) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid mobile number or email.");
            }
            account = find("mobile = ?", mobile);
        }
        if (account != null && account.lockedUntil() != null && account.lockedUntil().isAfter(com.kuberangold.palace.common.DatabaseClock.now(db))) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                "Too many wrong passwords. Try again in 15 minutes, or sign in with OTP.");
        }
        boolean matches = passwords.matches(password, account == null || account.hash() == null ? fallbackHash : account.hash());
        if (account == null || account.hash() == null || !matches) {
            if (account != null) {
                // The fifth failure starts a 15-minute lock and resets the counter (right-hand values are the old row).
                db.update("""
                    update palace.customer set
                        password_locked_until = case when failed_password_attempts + 1 >= ? then now() + interval '15 minutes'
                            else password_locked_until end,
                        failed_password_attempts = case when failed_password_attempts + 1 >= ? then 0 else failed_password_attempts + 1 end
                    where id = ?
                    """, MAX_FAILURES, MAX_FAILURES, account.id());
            }
            throw wrongCredentials();
        }
        db.update("update palace.customer set failed_password_attempts = 0, password_locked_until = null where id = ?", account.id());
        return new SignedIn(sessions.createSession(account.id(), false), account.id());
    }

    @Transactional
    public void setPassword(String authorization, String password) {
        UUID customerId = sessions.signedInCustomerId(authorization);
        Profile current = profile(customerId);
        if (current.hasPassword() && !sessions.recentlyVerifiedByOtp(authorization)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Verify your mobile number with an OTP before changing your password.");
        }
        validatePassword(password, current.mobile());
        db.update("""
            update palace.customer set password_hash = ?, password_changed_at = now(), failed_password_attempts = 0,
                password_locked_until = null where id = ?
            """, passwords.encode(password), customerId);
        // Other sessions end when the password changes; this one stays signed in.
        db.update("delete from palace.customer_session where customer_id = ? and token_hash <> ?", customerId,
            TokenHashing.sha256Hex(TokenHashing.bearerToken(authorization)));
    }

    public Profile updateProfile(UUID customerId, String rawName, String rawEmail) {
        String name = rawName == null ? "" : rawName.strip().replaceAll("\\s+", " ");
        if (name.length() < 2 || name.length() > 80) throw invalid("Enter your name (2 to 80 characters).");
        String email = rawEmail == null ? "" : rawEmail.strip().toLowerCase(Locale.ROOT);
        if (email.length() > 254 || !email.matches("[^@\\s]+@[^@\\s]+\\.[a-z]{2,}")) throw invalid("Enter a valid email ID.");
        try {
            db.update("update palace.customer set full_name = ?, email = ? where id = ?", name, email, customerId);
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email ID is already used by another Palace account.");
        }
        return profile(customerId);
    }

    static void validatePassword(String password, String mobile) {
        if (password == null || password.length() < 8 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw invalid("Use 8 or more characters for your password.");
        }
        if (!password.matches(".*[A-Za-z].*") || !password.matches(".*[0-9].*")) throw invalid("Use at least one letter and one number.");
        if (mobile != null && password.contains(mobile.replace("+91", ""))) throw invalid("Don't use your mobile number in your password.");
    }

    private Credentials find(String where, String value) {
        return db.query("select id, password_hash, failed_password_attempts, password_locked_until from palace.customer where " + where,
            (rs, i) -> new Credentials(rs.getObject(1, UUID.class), rs.getString(2), rs.getInt(3),
                rs.getTimestamp(4) == null ? null : rs.getTimestamp(4).toInstant()), value).stream().findFirst().orElse(null);
    }

    private static ResponseStatusException wrongCredentials() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The mobile number, email or password is incorrect.");
    }

    private static ResponseStatusException invalid(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
