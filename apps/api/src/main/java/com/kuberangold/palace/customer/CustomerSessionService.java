package com.kuberangold.palace.customer;

import com.kuberangold.palace.common.TokenHashing;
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

    String createSession(UUID customerId) {
        String token = TokenHashing.newSessionToken();
        db.update("delete from palace.customer_session where expires_at <= now()");
        db.update("insert into palace.customer_session values (?, ?, now() + interval '7 days')", TokenHashing.sha256Hex(token), customerId);
        return token;
    }

    /** Returns the verified mobile number for the session, or throws 401. */
    public String signedInMobile(String authorization) {
        return db.queryForList("""
            select c.mobile from palace.customer_session s join palace.customer c on c.id = s.customer_id
            where s.token_hash = ? and s.expires_at > now()
            """, String.class, tokenHash(authorization)).stream().findFirst().orElseThrow(CustomerSessionService::unauthorized);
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
