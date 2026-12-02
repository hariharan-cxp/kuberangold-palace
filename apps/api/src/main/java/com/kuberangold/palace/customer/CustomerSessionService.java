package com.kuberangold.palace.customer;

import com.kuberangold.palace.common.TokenHashing;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Seven-day customer bearer sessions, stored as token hashes. */
@Service
public class CustomerSessionService {
    private final JdbcTemplate db;

    CustomerSessionService(JdbcTemplate db) {
        this.db = db;
    }

    /** otpVerified marks sessions created by a verified OTP, which may set a new password for ten minutes. */
    String createSession(UUID customerId, boolean otpVerified) {
        String token = TokenHashing.newSessionToken();
        db.update("delete from palace.customer_session where expires_at <= now()");
        db.update("""
            insert into palace.customer_session (token_hash, customer_id, expires_at, otp_verified_at)
            values (?, ?, now() + interval '7 days', case when ? then now() end)
            """, TokenHashing.sha256Hex(token), customerId, otpVerified);
        return token;
    }

    /** True when this session came from an OTP verified in the last ten minutes. */
    boolean recentlyVerifiedByOtp(String authorization) {
        return Boolean.TRUE.equals(db.queryForObject("""
            select coalesce(bool_or(otp_verified_at > now() - interval '10 minutes'), false)
            from palace.customer_session where token_hash = ? and expires_at > now()
            """, Boolean.class, tokenHash(authorization)));
    }

    /** Returns the Palace customer ID for the session, or throws 401. */
    public UUID signedInCustomerId(String authorization) {
        return db.queryForList("""
            select customer_id from palace.customer_session where token_hash = ? and expires_at > now()
            """, UUID.class, tokenHash(authorization)).stream().findFirst().orElseThrow(CustomerSessionService::unauthorized);
    }

    /** The customer ID when the header carries a live session; empty for guests and expired sessions. */
    public Optional<UUID> customerIdIfSignedIn(String authorization) {
        String token = TokenHashing.bearerToken(authorization);
        if (token == null) return Optional.empty();
        return db.queryForList("""
            select customer_id from palace.customer_session where token_hash = ? and expires_at > now()
            """, UUID.class, TokenHashing.sha256Hex(token)).stream().findFirst();
    }

    public void signOut(String authorization) {
        db.update("delete from palace.customer_session where token_hash = ?", tokenHash(authorization));
    }

    private static String tokenHash(String authorization) {
        String token = TokenHashing.bearerToken(authorization);
        if (token == null) throw unauthorized();
        return TokenHashing.sha256Hex(token);
    }

    private static ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to My Palace.");
    }
}
