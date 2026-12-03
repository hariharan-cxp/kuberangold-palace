package com.kuberangold.palace.customer;

import com.kuberangold.palace.common.TokenHashing;
import com.kuberangold.palace.customer.KuberanGoldLookupClient.LookupResult;
import com.kuberangold.palace.customer.KuberanGoldLookupClient.LookupUnavailableException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Links a Palace customer to the KuberanGold customer with the same verified mobile number.
 * Lookups never block or fail Palace sign-in: an unavailable lookup leaves the customer in
 * retry_pending with backoff. A linked KuberanGold ID is never silently replaced; a different
 * answer for the same number moves the link to conflict for staff to resolve.
 */
@Service
public class CustomerLinkService {
    private static final Logger LOG = LoggerFactory.getLogger(CustomerLinkService.class);
    private static final int[] RETRY_MINUTES = {1, 5, 30};

    private final JdbcTemplate db;
    private final KuberanGoldLookupClient lookup;
    private final boolean walletPaymentsEnabled;

    CustomerLinkService(JdbcTemplate db, KuberanGoldLookupClient lookup,
            @Value("${PALACE_WALLET_PAYMENTS_ENABLED:false}") boolean walletPaymentsEnabled) {
        this.db = db;
        this.lookup = lookup;
        this.walletPaymentsEnabled = walletPaymentsEnabled;
    }

    /** The link state shown in My Palace. walletPaymentsAvailable needs the capability flag and an eligible link. */
    public record LinkStatus(String status, Instant linkedAt, boolean walletPaymentsAvailable) {}

    private record LinkRow(String status, UUID kuberangoldId, Boolean walletEligible, int attempts, Instant nextCheckAt, Instant linkedAt) {}

    /** After a successful OTP: always retries unchecked and pending customers; others follow their schedule. */
    public void refreshAfterSignIn(UUID customerId) {
        refresh(customerId, true);
    }

    /** When My Palace loads: only checks when the schedule says a check is due. */
    public void refreshIfDue(UUID customerId) {
        refresh(customerId, false);
    }

    /**
     * A staff "Check again": looks the customer up now, whatever the schedule says. Returns false when lookups are turned off in
     * this environment. Conflicts are left alone; they need a person to resolve them.
     */
    public boolean checkNow(UUID customerId) {
        if (!lookup.enabled()) return false;
        refresh(customerId, true, true);
        return true;
    }

    public LinkStatus status(UUID customerId) {
        LinkRow row = find(customerId);
        if (row == null) return new LinkStatus("not_checked", null, false);
        boolean wallet = walletPaymentsEnabled && "linked".equals(row.status()) && Boolean.TRUE.equals(row.walletEligible());
        return new LinkStatus(row.status(), row.linkedAt(), wallet);
    }

    private void refresh(UUID customerId, boolean afterSignIn) {
        refresh(customerId, afterSignIn, false);
    }

    private void refresh(UUID customerId, boolean afterSignIn, boolean force) {
        try {
            if (!lookup.enabled()) return;
            db.update("insert into palace.customer_link (customer_id, status) values (?, 'not_checked') on conflict do nothing", customerId);
            LinkRow row = find(customerId);
            if (row == null || "conflict".equals(row.status())) return;
            boolean retryNow = afterSignIn && ("not_checked".equals(row.status()) || "retry_pending".equals(row.status()));
            if (!force && !retryNow && row.nextCheckAt().isAfter(com.kuberangold.palace.common.DatabaseClock.now(db))) return;
            String mobile = db.queryForObject("select mobile from palace.customer where id = ?", String.class, customerId);
            LookupResult result;
            try {
                result = lookup.lookup(mobile, customerId);
            } catch (LookupUnavailableException exception) {
                recordUnavailable(customerId, row, exception.getMessage(), mobile);
                return;
            }
            apply(customerId, row, result);
        } catch (RuntimeException exception) {
            // Linking is best effort; a database or programming error here must not break sign-in.
            LOG.warn("KuberanGold link refresh failed for Palace customer {}", customerId, exception);
        }
    }

    private void apply(UUID customerId, LinkRow row, LookupResult result) {
        boolean wasLinked = "linked".equals(row.status()) || "ineligible".equals(row.status());
        if (!result.matched()) {
            if (wasLinked && row.kuberangoldId() != null) {
                conflict(customerId, null, "linked number no longer matches a KuberanGold customer");
            } else {
                update(customerId, "no_match", null, null, "7 days", null);
            }
            return;
        }
        if (row.kuberangoldId() != null && !row.kuberangoldId().equals(result.customerId())) {
            conflict(customerId, result.customerId(), "number now matches a different KuberanGold customer");
            return;
        }
        String status = result.active() ? "linked" : "ineligible";
        try {
            update(customerId, status, result.customerId(), result.active() && result.walletPaymentsEligible(),
                "24 hours", null);
        } catch (DuplicateKeyException exception) {
            conflict(customerId, result.customerId(), "KuberanGold customer already linked to another Palace customer");
        }
    }

    private void update(UUID customerId, String status, UUID kuberangoldId, Boolean walletEligible, String nextCheck, String error) {
        db.update("""
            update palace.customer_link set status = ?, kuberangold_customer_id = ?, wallet_eligible = ?, attempts = 0,
                last_error = ?, checked_at = now(), next_check_at = now() + ?::interval,
                linked_at = case when ? = 'linked' then coalesce(linked_at, now()) else linked_at end
            where customer_id = ?
            """, status, kuberangoldId, walletEligible, error, nextCheck, status, customerId);
        event(customerId, status, kuberangoldId, error);
    }

    private void conflict(UUID customerId, UUID conflictingId, String detail) {
        db.update("""
            update palace.customer_link set status = 'conflict', conflicting_customer_id = ?, wallet_eligible = false,
                last_error = ?, checked_at = now() where customer_id = ?
            """, conflictingId, detail, customerId);
        event(customerId, "conflict", conflictingId, detail);
        LOG.warn("KuberanGold link conflict for Palace customer {}: {}", customerId, detail);
    }

    private void recordUnavailable(UUID customerId, LinkRow row, String reason, String mobile) {
        int attempts = row.attempts() + 1;
        int minutes = RETRY_MINUTES[Math.min(attempts, RETRY_MINUTES.length) - 1];
        // A known link stays usable during an outage; only unlinked customers move to retry_pending.
        String status = "linked".equals(row.status()) || "ineligible".equals(row.status()) ? row.status() : "retry_pending";
        db.update("""
            update palace.customer_link set status = ?, attempts = ?, last_error = ?, checked_at = now(),
                next_check_at = now() + make_interval(mins => ?) where customer_id = ?
            """, status, attempts, reason, minutes, customerId);
        if (!status.equals(row.status())) event(customerId, status, null, reason);
        LOG.info("KuberanGold lookup unavailable ({}) for mobile hash {}; retry in {} min", reason,
            TokenHashing.sha256Hex(mobile).substring(0, 12), minutes);
    }

    private void event(UUID customerId, String status, UUID kuberangoldId, String detail) {
        db.update("insert into palace.customer_link_event (customer_id, status, kuberangold_customer_id, detail) values (?, ?, ?, ?)",
            customerId, status, kuberangoldId, detail);
    }

    private LinkRow find(UUID customerId) {
        return db.query("""
            select status, kuberangold_customer_id, wallet_eligible, attempts, next_check_at, linked_at
            from palace.customer_link where customer_id = ?
            """, (rs, i) -> new LinkRow(rs.getString(1), rs.getObject(2, UUID.class), (Boolean) rs.getObject(3), rs.getInt(4),
                rs.getTimestamp(5).toInstant(), instant(rs.getTimestamp(6))), customerId).stream().findFirst().orElse(null);
    }

    private static Instant instant(Timestamp value) {
        return value == null ? null : value.toInstant();
    }
}
