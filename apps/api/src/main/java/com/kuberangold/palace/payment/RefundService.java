package com.kuberangold.palace.payment;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

/**
 * Refunds go back to the original payment method (D13): card, UPI and net banking through the gateway, wallet
 * payments to the KuberanGold Wallet, and Manual payments by a bank transfer that staff record. A refund is created
 * inside the caller's transaction and sent once that commits, so nothing leaves Palace for a change that rolled back.
 * The KP-REF is the idempotency key at the gateway and at KuberanGold, so a retry can never pay twice; a database
 * trigger stops refunds for one payment from exceeding it.
 */
@Service
public class RefundService {
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final String SELECT = """
        select r.reference, p.reference, p.method, p.instrument, r.amount, r.destination, r.status, r.source, r.reason, r.provider_reference,
            r.failure_reason, r.attempts, r.created_at, r.settled_at, o.number, t.reference
        from palace.refund r join palace.payment p on p.id = r.payment_id join palace.customer_order o on o.id = r.order_id
        left join palace.order_return t on t.id = r.return_id
        """;
    private static final RowMapper<Refund> ROW = (rs, i) -> new Refund(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
        rs.getBigDecimal(5).toPlainString(), rs.getString(6), rs.getString(7), rs.getString(8), rs.getString(9), rs.getString(10), rs.getString(11),
        rs.getInt(12), rs.getTimestamp(13).toInstant(), rs.getTimestamp(14) == null ? null : rs.getTimestamp(14).toInstant(), rs.getString(15), rs.getString(16));
    private final JdbcTemplate db;
    private final TestGatewayRefunds gateway;
    private final KuberanGoldWalletClient wallet;
    private final TransactionTemplate separate;

    RefundService(JdbcTemplate db, TestGatewayRefunds gateway, KuberanGoldWalletClient wallet, PlatformTransactionManager transactions) {
        this.db = db;
        this.gateway = gateway;
        this.wallet = wallet;
        this.separate = new TransactionTemplate(transactions);
        this.separate.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    /** The order's settled payment, the one a cancellation or return refunds. */
    public UUID paidPayment(UUID orderId) {
        return db.queryForList("select id from palace.payment where order_id = ? and status = 'succeeded' and not needs_refund", UUID.class, orderId)
            .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "This order has no settled payment to refund."));
    }

    /**
     * Creates a refund in the caller's transaction and sends it after commit. Returns the KP-REF.
     * source is cancellation, returned_to_palace, return or late_payment.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public String create(UUID paymentId, BigDecimal amount, String source, UUID returnId, String reason, String actor) {
        Map<String, Object> payment = db.queryForMap("select order_id, method, amount from palace.payment where id = ? for update", paymentId);
        BigDecimal refunded = db.queryForObject("select coalesce(sum(amount), 0) from palace.refund where payment_id = ?", BigDecimal.class, paymentId);
        if (amount.signum() <= 0 || refunded.add(amount).compareTo((BigDecimal) payment.get("amount")) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Refunds can't exceed the amount paid.");
        }
        String destination = switch ((String) payment.get("method")) {
            case "wallet" -> "wallet";
            case "manual" -> "bank_transfer";
            default -> "gateway";
        };
        var created = db.queryForMap("""
            insert into palace.refund (payment_id, order_id, amount, destination, source, return_id, reason, created_by) values (?, ?, ?, ?, ?, ?, ?, ?)
            returning id, reference
            """, paymentId, payment.get("order_id"), amount, destination, source, returnId, reason, actor);
        String reference = (String) created.get("reference");
        event((UUID) created.get("id"), "created", reason, actor);
        if (!"bank_transfer".equals(destination)) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    send(reference, actor);
                }
            });
        }
        return reference;
    }

    /** Sends a pending gateway or wallet refund. Safe to call again: the provider returns the first result for the same KP-REF. */
    public Refund send(String reference, String actor) {
        Refund refund = find(reference);
        if (!"pending".equals(refund.status()) || "bank_transfer".equals(refund.destination())) return refund;
        String providerReference = null, failure = null;
        try {
            if ("wallet".equals(refund.destination())) {
                try {
                    providerReference = wallet.credit(refund.paymentReference(), reference, refund.amount()).transactionId();
                } catch (KuberanGoldWalletClient.Unavailable unavailable) {
                    // The answer was lost: KuberanGold may have made the credit. Look it up by KP-REF before calling it failed.
                    providerReference = wallet.findCredit(reference).map(KuberanGoldWalletClient.Credit::transactionId).orElse(null);
                    if (providerReference == null) failure = "KuberanGold didn't answer. Retry the refund.";
                }
            } else {
                providerReference = gateway.refund(refund.paymentReference(), reference, new BigDecimal(refund.amount()));
            }
        } catch (KuberanGoldWalletClient.Refused refused) {
            failure = "KuberanGold refused the credit (" + refused.code + ").";
        } catch (KuberanGoldWalletClient.Unavailable unavailable) {
            failure = "KuberanGold didn't answer. Retry the refund.";
        } catch (TestGatewayRefunds.Declined declined) {
            failure = declined.getMessage();
        }
        String provider = providerReference, reason = failure;
        separate.executeWithoutResult(status -> settle(reference, provider, reason, actor));
        return find(reference);
    }

    private void settle(String reference, String providerReference, String failure, String actor) {
        Map<String, Object> row = db.queryForMap("select id, order_id, status, amount, destination from palace.refund where reference = ? for update", reference);
        if (!"pending".equals(row.get("status"))) return;
        UUID id = (UUID) row.get("id");
        if (providerReference != null) {
            db.update("""
                update palace.refund set status = 'succeeded', provider_reference = ?, failure_reason = null, attempts = attempts + 1, settled_at = now(),
                    updated_at = now() where id = ?
                """, providerReference, id);
            event(id, "succeeded", providerReference, actor);
            orderEvent((UUID) row.get("order_id"), "refunded", refundedDetail((BigDecimal) row.get("amount"), (String) row.get("destination")), actor);
        } else {
            db.update("update palace.refund set status = 'failed', failure_reason = ?, attempts = attempts + 1, updated_at = now() where id = ?", failure, id);
            event(id, "failed", failure, actor);
        }
    }

    /** Staff retry of a failed gateway or wallet refund, with the same KP-REF. */
    public Refund retry(String reference, String actor) {
        separate.executeWithoutResult(status -> {
            Map<String, Object> row = db.queryForMap("select id, status, destination from palace.refund where reference = ? for update", reference(reference));
            if (!"failed".equals(row.get("status")) || "bank_transfer".equals(row.get("destination"))) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Only a failed gateway or wallet refund can be retried.");
            }
            db.update("update palace.refund set status = 'pending', updated_at = now() where id = ?", row.get("id"));
            event((UUID) row.get("id"), "retried", "", actor);
        });
        return send(reference, actor);
    }

    public record BankTransfer(String utr, LocalDate paidOn) {}

    /** Staff record the bank transfer that refunded a Manual payment. */
    @Transactional
    public Refund recordBankTransfer(String reference, BankTransfer transfer, String actor) {
        Map<String, Object> row = db.queryForMap("select id, order_id, status, destination, amount from palace.refund where reference = ? for update", reference(reference));
        if (!"bank_transfer".equals(row.get("destination")) || !"pending".equals(row.get("status"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only a pending bank-transfer refund can be recorded.");
        }
        String utr = transfer == null || transfer.utr() == null ? "" : transfer.utr().strip().toUpperCase();
        if (!utr.matches("[A-Z0-9]{6,30}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter the transfer's UTR or reference (6 to 30 letters or digits).");
        LocalDate today = com.kuberangold.palace.common.DatabaseClock.today(db);
        if (transfer.paidOn() == null || transfer.paidOn().isAfter(today) || transfer.paidOn().isBefore(today.minusDays(30))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter the date the transfer was sent, within the last 30 days.");
        }
        UUID id = (UUID) row.get("id");
        db.update("update palace.refund set status = 'succeeded', provider_reference = ?, attempts = attempts + 1, settled_at = now(), updated_at = now() where id = ?", utr, id);
        event(id, "bank_transfer_recorded", utr + " · sent " + transfer.paidOn(), actor);
        orderEvent((UUID) row.get("order_id"), "refunded", refundedDetail((BigDecimal) row.get("amount"), "bank_transfer"), actor);
        return find(reference);
    }

    /** Refunds what's left of a payment flagged Refund needed (it arrived late or twice). */
    @Transactional
    public String refundLatePayment(String paymentReference, String actor) {
        Map<String, Object> payment = db.query("select id, amount, needs_refund from palace.payment where reference = ? for update",
            (rs, i) -> Map.<String, Object>of("id", rs.getObject(1, UUID.class), "amount", rs.getBigDecimal(2), "needs", rs.getBoolean(3)), paymentReference)
            .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found."));
        if (!(Boolean) payment.get("needs")) throw new ResponseStatusException(HttpStatus.CONFLICT, "This payment isn't flagged for a refund.");
        BigDecimal refunded = db.queryForObject("select coalesce(sum(amount), 0) from palace.refund where payment_id = ?", BigDecimal.class, payment.get("id"));
        BigDecimal left = ((BigDecimal) payment.get("amount")).subtract(refunded);
        if (left.signum() <= 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "This payment is already refunded.");
        return create((UUID) payment.get("id"), left, "late_payment", null, "Payment arrived after the order was paid or closed", actor);
    }

    public Refund find(String reference) {
        return db.query(SELECT + " where r.reference = ?", ROW, reference(reference)).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Refund not found."));
    }

    public List<Refund> forOrder(UUID orderId) {
        return db.query(SELECT + " where r.order_id = ? order by r.created_at", ROW, orderId);
    }

    public record RefundEvent(String type, String detail, String actor, java.time.Instant createdAt) {}

    public List<RefundEvent> events(String reference) {
        return db.query("select e.type, e.detail, e.actor, e.created_at from palace.refund_event e join palace.refund r on r.id = e.refund_id where r.reference = ? order by e.id",
            (rs, i) -> new RefundEvent(rs.getString(1), rs.getString(2), rs.getString(3), rs.getTimestamp(4).toInstant()), reference(reference));
    }

    public record LatePayment(String paymentReference, String orderNumber, String method, String instrument, String amount, String refunded, java.time.Instant settledAt) {}

    /** Staff queue. state: pending (incl. bank transfers to send), failed, done, or needed (late payments not yet refunded). */
    public List<Refund> list(String state, String query) {
        String where = switch (state == null ? "" : state) {
            case "failed" -> "r.status = 'failed'";
            case "done" -> "r.status = 'succeeded'";
            default -> "r.status = 'pending'";
        };
        String text = query == null ? "" : query.strip();
        String like = "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return db.query(SELECT + " where " + where + " and (? = '' or r.reference ilike ? or o.number ilike ? or p.reference ilike ?) order by r.created_at desc limit 200",
            ROW, text, like, like, like);
    }

    public List<LatePayment> latePayments() {
        return db.query("""
            select p.reference, o.number, p.method, p.instrument, p.amount, coalesce((select sum(r.amount) from palace.refund r where r.payment_id = p.id), 0), p.settled_at
            from palace.payment p join palace.customer_order o on o.id = p.order_id
            where p.needs_refund and p.amount > coalesce((select sum(r.amount) from palace.refund r where r.payment_id = p.id), 0)
            order by p.settled_at
            """, (rs, i) -> new LatePayment(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getBigDecimal(5).toPlainString(),
                rs.getBigDecimal(6).toPlainString(), rs.getTimestamp(7) == null ? null : rs.getTimestamp(7).toInstant()));
    }

    /** When the oldest failed refund last failed, and when the oldest payment still needing a refund arrived. */
    public Map<String, java.time.Instant> oldest() {
        Map<String, java.time.Instant> oldest = new java.util.HashMap<>();
        db.query("""
            select (select min(updated_at) from palace.refund where status = 'failed'),
                (select min(p.settled_at) from palace.payment p where p.needs_refund
                    and p.amount > coalesce((select sum(r.amount) from palace.refund r where r.payment_id = p.id), 0))
            """, rs -> {
            if (rs.getTimestamp(1) != null) oldest.put("failed", rs.getTimestamp(1).toInstant());
            if (rs.getTimestamp(2) != null) oldest.put("needed", rs.getTimestamp(2).toInstant());
        });
        return oldest;
    }

    public Map<String, Long> counts() {
        return db.queryForObject("""
            select count(*) filter (where status = 'pending'), count(*) filter (where status = 'failed'),
                (select count(*) from palace.payment p where p.needs_refund and p.amount > coalesce((select sum(r.amount) from palace.refund r where r.payment_id = p.id), 0))
            from palace.refund
            """, (rs, i) -> Map.of("pending", rs.getLong(1), "failed", rs.getLong(2), "needed", rs.getLong(3)));
    }

    static String refundedDetail(BigDecimal amount, String destination) {
        String where = switch (destination) {
            case "wallet" -> "your KuberanGold Wallet";
            case "bank_transfer" -> "your bank account";
            default -> "your original payment method";
        };
        return "₹" + amount.toPlainString() + " refunded to " + where + ".";
    }

    private void event(UUID refundId, String type, String detail, String actor) {
        db.update("insert into palace.refund_event (refund_id, type, detail, actor) values (?, ?, ?, ?)", refundId, type, detail == null ? "" : detail, actor);
    }

    private void orderEvent(UUID orderId, String type, String detail, String actor) {
        db.update("insert into palace.customer_order_event (order_id, type, detail, actor) values (?, ?, ?, ?)", orderId, type, detail, actor);
        db.update("update palace.customer_order set customer_update_at = now() where id = ?", orderId);
    }

    private static String reference(String value) {
        return value == null ? "" : value.strip().toUpperCase();
    }
}
