package com.kuberangold.palace.customer;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Mobile one-time codes for customer sign-in. Codes last five minutes, allow five attempts, and can be
 * replaced after a one-minute cooldown. Only the local console delivery path exists so far, and the
 * production profile always blocks it.
 */
@Service
public class CustomerOtpService {
    private static final Logger LOG = LoggerFactory.getLogger(CustomerOtpService.class);
    static final int VALID_SECONDS = 300;
    static final int COOLDOWN_SECONDS = 60;
    private static final int MAX_ATTEMPTS = 5;

    private final JdbcTemplate db;
    private final Environment environment;
    private final CustomerSessionService sessions;
    private final boolean consoleEnabled;
    private final boolean previewEnabled;
    private final SecureRandom random = new SecureRandom();
    /** Per-process HMAC key, so restarting the API invalidates outstanding codes. */
    private final byte[] codeKey = new byte[32];

    CustomerOtpService(JdbcTemplate db, Environment environment, CustomerSessionService sessions,
            @Value("${PALACE_CUSTOMER_CONSOLE_OTP_ENABLED:false}") boolean consoleEnabled,
            @Value("${DEVELOPMENT_OTP_PREVIEW_ENABLED:false}") boolean previewEnabled) {
        this.db = db;
        this.environment = environment;
        this.sessions = sessions;
        this.consoleEnabled = consoleEnabled;
        this.previewEnabled = previewEnabled;
        random.nextBytes(codeKey);
    }

    /** A newly issued code. developmentCode is set only when the development preview flag is on. */
    public record IssuedCode(UUID challengeId, String developmentCode) {}

    /** A verified sign-in: the new session token and the Palace customer it belongs to. */
    public record SignedIn(String token, UUID customerId) {}

    /** live: not yet expired, judged by the database clock, which also set expires_at, so app/database clock drift cannot expire codes early. */
    private record OtpChallenge(String mobile, String codeHash, boolean live, int attempts, boolean used) {}

    public IssuedCode requestCode(String rawMobile) {
        requireConsoleDelivery();
        String mobile = normalizeIndianMobile(rawMobile);
        UUID challengeId = UUID.randomUUID();
        String code = String.format(Locale.ROOT, "%06d", random.nextInt(1_000_000));
        int inserted = db.update("""
            insert into palace.customer_otp (mobile, challenge_id, code_hash, expires_at, resend_at)
            values (?, ?, ?, now() + make_interval(secs => ?), now() + make_interval(secs => ?))
            on conflict (mobile) do update set challenge_id = excluded.challenge_id, code_hash = excluded.code_hash,
                expires_at = excluded.expires_at, resend_at = excluded.resend_at, attempts = 0, used = false
            where palace.customer_otp.resend_at <= now()
            """, mobile, challengeId, codeHash(challengeId, code), VALID_SECONDS, COOLDOWN_SECONDS);
        if (inserted == 0) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Wait one minute between code requests.");
        }
        if (!previewEnabled) LOG.info("Palace development OTP ending in {}: {}", mobile.substring(mobile.length() - 4), code);
        return new IssuedCode(challengeId, previewEnabled ? code : null);
    }

    /** Checks the code, creates the Palace customer on first sign-in, and returns a new session token. */
    @Transactional(noRollbackFor = ResponseStatusException.class)
    public SignedIn verifyCode(UUID challengeId, String code) {
        requireConsoleDelivery();
        if (challengeId == null || code == null || !code.matches("[0-9]{6}")) throw invalidCode();
        OtpChallenge challenge = db.query("""
            select mobile, code_hash, expires_at > now(), attempts, used from palace.customer_otp where challenge_id = ? for update
            """, (row, index) -> new OtpChallenge(row.getString(1), row.getString(2),
                row.getBoolean(3), row.getInt(4), row.getBoolean(5)), challengeId)
            .stream().findFirst().orElseThrow(CustomerOtpService::invalidCode);
        if (challenge.used() || challenge.attempts() >= MAX_ATTEMPTS || !challenge.live()) throw invalidCode();
        if (!MessageDigest.isEqual(challenge.codeHash().getBytes(StandardCharsets.US_ASCII),
                codeHash(challengeId, code).getBytes(StandardCharsets.US_ASCII))) {
            db.update("update palace.customer_otp set attempts = attempts + 1 where challenge_id = ?", challengeId);
            throw invalidCode();
        }
        db.update("update palace.customer_otp set used = true where challenge_id = ?", challengeId);
        db.update("insert into palace.customer (id, mobile) values (?, ?) on conflict (mobile) do nothing", UUID.randomUUID(), challenge.mobile());
        UUID customerId = db.queryForObject("select id from palace.customer where mobile = ?", UUID.class, challenge.mobile());
        return new SignedIn(sessions.createSession(customerId, true), customerId);
    }

    private void requireConsoleDelivery() {
        boolean production = environment.acceptsProfiles(Profiles.of("production", "prod"));
        if (production || !consoleEnabled) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Palace mobile sign-in is currently unavailable.");
        }
    }

    private String codeHash(UUID challengeId, String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(codeKey, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal((challengeId + ":" + code).getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException(exception);
        }
    }

    /** Accepts 10 digits, optionally with +91, spaces or hyphens, and returns +91XXXXXXXXXX. */
    static String normalizeIndianMobile(String value) {
        String mobile = value == null ? "" : value.strip().replaceAll("[ -]", "");
        if (mobile.startsWith("+91")) mobile = mobile.substring(3);
        if (!mobile.matches("[6-9][0-9]{9}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid 10-digit Indian mobile number.");
        }
        return "+91" + mobile;
    }

    private static ResponseStatusException invalidCode() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "This code is invalid or expired. Try again or request a new code.");
    }
}
