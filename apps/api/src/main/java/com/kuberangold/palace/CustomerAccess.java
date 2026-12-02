package com.kuberangold.palace;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/customer-api/session")
public class CustomerAccess {
    private static final Logger LOG = LoggerFactory.getLogger(CustomerAccess.class);
    private static final int VALID_SECONDS = 300;
    private static final int COOLDOWN_SECONDS = 60;
    private final JdbcTemplate db;
    private final Environment environment;
    private final boolean consoleEnabled;
    private final boolean previewEnabled;
    private final SecureRandom random = new SecureRandom();
    private final byte[] key = new byte[32];

    CustomerAccess(JdbcTemplate db, Environment environment,
            @Value("${PALACE_CUSTOMER_CONSOLE_OTP_ENABLED:false}") boolean consoleEnabled,
            @Value("${DEVELOPMENT_OTP_PREVIEW_ENABLED:false}") boolean previewEnabled) {
        this.db = db;
        this.environment = environment;
        this.consoleEnabled = consoleEnabled;
        this.previewEnabled = previewEnabled;
        random.nextBytes(key);
    }

    record Mobile(String mobile) {}
    record Verification(UUID challengeId, String code) {}
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Challenge(UUID challengeId, int expiresInSeconds, int resendAfterSeconds, String developmentOtp) {}
    record Profile(String mobile) {}
    record Session(String token) {}
    record OtpState(String mobile, String hash, Instant expiresAt, int attempts, boolean used) {}

    @PostMapping("/otp/request")
    ResponseEntity<Challenge> request(@RequestBody Mobile input) {
        requireConsoleDelivery();
        String mobile = normalize(input.mobile());
        UUID id = UUID.randomUUID();
        String code = String.format(Locale.ROOT, "%06d", random.nextInt(1_000_000));
        int inserted = db.update("""
            insert into palace.customer_otp (mobile, challenge_id, code_hash, expires_at, resend_at)
            values (?, ?, ?, now() + make_interval(secs => ?), now() + make_interval(secs => ?))
            on conflict (mobile) do update set challenge_id = excluded.challenge_id, code_hash = excluded.code_hash,
                expires_at = excluded.expires_at, resend_at = excluded.resend_at, attempts = 0, used = false
            where palace.customer_otp.resend_at <= now()
            """, mobile, id, hash(id + ":" + code), VALID_SECONDS, COOLDOWN_SECONDS);
        if (inserted == 0) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Wait one minute between code requests.");
        }
        if (!previewEnabled) LOG.info("Palace development OTP ending in {}: {}", mobile.substring(mobile.length() - 4), code);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(new Challenge(id, VALID_SECONDS, COOLDOWN_SECONDS, previewEnabled ? code : null));
    }

    @PostMapping("/otp/verify")
    @Transactional(noRollbackFor = ResponseStatusException.class)
    ResponseEntity<Session> verify(@RequestBody Verification input) {
        requireConsoleDelivery();
        if (input.challengeId() == null || input.code() == null || !input.code().matches("[0-9]{6}")) throw invalidCode();
        var challenge = db.query("""
            select mobile, code_hash, expires_at, attempts, used from palace.customer_otp where challenge_id = ? for update
            """, (row, index) -> new OtpState(row.getString(1), row.getString(2),
                row.getTimestamp(3).toInstant(), row.getInt(4), row.getBoolean(5)), input.challengeId())
            .stream().findFirst().orElseThrow(CustomerAccess::invalidCode);
        if (challenge.used() || challenge.attempts() >= 5 || !challenge.expiresAt().isAfter(Instant.now())) throw invalidCode();
        if (!java.security.MessageDigest.isEqual(challenge.hash().getBytes(StandardCharsets.US_ASCII),
                hash(input.challengeId() + ":" + input.code()).getBytes(StandardCharsets.US_ASCII))) {
            db.update("update palace.customer_otp set attempts = attempts + 1 where challenge_id = ?", input.challengeId());
            throw invalidCode();
        }
        db.update("update palace.customer_otp set used = true where challenge_id = ?", input.challengeId());
        db.update("insert into palace.customer (id, mobile) values (?, ?) on conflict (mobile) do nothing", UUID.randomUUID(), challenge.mobile());
        UUID customer = db.queryForObject("select id from palace.customer where mobile = ?", UUID.class, challenge.mobile());
        String token = UUID.randomUUID() + "." + UUID.randomUUID();
        db.update("delete from palace.customer_session where expires_at <= now()");
        db.update("insert into palace.customer_session values (?, ?, now() + interval '7 days')", sessionHash(token), customer);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Session(token));
    }

    @GetMapping
    ResponseEntity<Profile> profile(@RequestHeader(value = "Authorization", required = false) String authorization) {
        String mobile = db.queryForList("""
            select c.mobile from palace.customer_session s join palace.customer c on c.id = s.customer_id
            where s.token_hash = ? and s.expires_at > now()
            """, String.class, sessionHash(token(authorization))).stream().findFirst().orElseThrow(CustomerAccess::unauthorized);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Profile(mobile));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        db.update("delete from palace.customer_session where token_hash = ?", sessionHash(token(authorization)));
    }

    private void requireConsoleDelivery() {
        boolean production = environment.acceptsProfiles(org.springframework.core.env.Profiles.of("production", "prod"));
        if (production || !consoleEnabled) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Palace mobile sign-in is currently unavailable.");
        }
    }

    private String hash(String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private static String sessionHash(String token) {
        try {
            return HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private static String token(String authorization) {
        if (authorization == null || !authorization.matches("Bearer [a-f0-9.-]{73}")) throw unauthorized();
        return authorization.substring(7);
    }

    private static String normalize(String value) {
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

    private static ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to My Palace.");
    }
}
