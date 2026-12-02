package com.kuberangold.palace.payment;

import com.kuberangold.palace.order.OrderService;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Staff → Payments: Manual payments awaiting verification against the bank statement.
 * Approval needs the amount received to match the order total exactly and a note; a UTR can be approved once.
 * Rejection needs a reason, ends the order as "Payment not received" and releases its stock.
 * Waiting longer than {@value #OVERDUE_HOURS} hours is flagged overdue; nothing happens automatically.
 */
@Service
public class ManualPaymentReviewService {
    static final int OVERDUE_HOURS = 48;
    private static final String SELECT = """
        select p.reference, o.number, c.reference, coalesce(c.full_name, o.shipping_address->>'fullName'), '••••••' || right(c.mobile, 4),
            o.amount_payable, m.amount_entered, m.utr, m.paid_on, m.paid_from, m.submitted_at,
            m.decision is null and m.submitted_at < now() - make_interval(hours => %d),
            m.decision, m.decided_by, m.decided_at, m.decision_reason, m.amount_received
        from palace.manual_payment m join palace.payment p on p.id = m.payment_id
        join palace.customer_order o on o.id = p.order_id join palace.customer c on c.id = o.customer_id
        """.formatted(OVERDUE_HOURS);
    private final JdbcTemplate db;
    private final OrderService orders;

    ManualPaymentReviewService(JdbcTemplate db, OrderService orders) {
        this.db = db;
        this.orders = orders;
    }

    List<ManualPaymentReview> list(String state, String query) {
        String where = switch (state == null ? "" : state) {
            case "approved" -> "m.decision = 'approved'";
            case "rejected" -> "m.decision = 'rejected'";
            case "all" -> "true";
            default -> "m.decision is null";
        };
        String text = query == null ? "" : query.strip();
        String like = "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return db.query(SELECT + " where " + where + """
             and (? = '' or m.utr ilike ? or o.number ilike ? or p.reference ilike ? or c.reference ilike ?)
            order by case when m.decision is null then m.submitted_at end asc, m.decided_at desc nulls last limit 200
            """, ManualPaymentReviewService::map, text, like, like, like, like);
    }

    ManualPaymentReview get(String reference) {
        return db.query(SELECT + " where upper(p.reference) = upper(?)", ManualPaymentReviewService::map, reference).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found."));
    }

    /** When the longest-waiting Manual payment was submitted, or null when none is waiting. */
    public java.time.Instant oldestAwaiting() {
        java.sql.Timestamp at = db.queryForObject("select min(submitted_at) from palace.manual_payment where decision is null", java.sql.Timestamp.class);
        return at == null ? null : at.toInstant();
    }

    public long awaitingCount() {
        return db.queryForObject("select count(*) from palace.manual_payment where decision is null", Long.class);
    }

    @Transactional
    ManualPaymentReview approve(String reference, String amountReceived, String note, String actor) {
        Locked locked = lockUndecided(reference);
        BigDecimal received;
        try {
            received = new BigDecimal(amountReceived == null ? "" : amountReceived.replace(",", "").strip());
        } catch (NumberFormatException exception) {
            throw bad("Enter the amount received, as shown on the bank statement.");
        }
        if (received.compareTo(locked.order().amount()) != 0) {
            throw bad("The amount received must match the order total of ₹" + locked.order().amount().toPlainString()
                + ". If it doesn't, reject the payment and contact the customer.");
        }
        String why = reason(note, "Add a note, for example the bank statement date.");
        try {
            db.update("""
                update palace.manual_payment set decision = 'approved', decided_by = ?, decided_at = now(), decision_reason = ?, amount_received = ?
                where payment_id = ?
                """, actor, why, received, locked.paymentId());
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This UTR is already approved for another payment.");
        }
        db.update("update palace.payment set status = 'succeeded', settled_at = now(), updated_at = now() where id = ?", locked.paymentId());
        db.update("insert into palace.payment_event (payment_id, type, detail) values (?, 'approved', ?)", locked.paymentId(), why + " · " + actor);
        orders.markPaid(locked.order(), reference, "Manual payment", actor);
        return get(reference);
    }

    @Transactional
    ManualPaymentReview reject(String reference, String reason, String actor) {
        Locked locked = lockUndecided(reference);
        String why = reason(reason, "Give the reason, for example: no credit found for this UTR.");
        db.update("update palace.manual_payment set decision = 'rejected', decided_by = ?, decided_at = now(), decision_reason = ? where payment_id = ?",
            actor, why, locked.paymentId());
        db.update("update palace.payment set status = 'failed', failure_reason = ?, settled_at = now(), updated_at = now() where id = ?", why, locked.paymentId());
        db.update("insert into palace.payment_event (payment_id, type, detail) values (?, 'rejected', ?)", locked.paymentId(), why + " · " + actor);
        orders.markPaymentRejected(locked.order(), "Payment not received: " + why, actor);
        return get(reference);
    }

    private record Locked(UUID paymentId, OrderService.PayableOrder order) {}

    private Locked lockUndecided(String reference) {
        var rows = db.queryForList("""
            select p.id, p.order_id, m.decision from palace.payment p join palace.manual_payment m on m.payment_id = p.id
            where upper(p.reference) = upper(?) for update of p, m
            """, reference);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found.");
        if (rows.getFirst().get("decision") != null) throw new ResponseStatusException(HttpStatus.CONFLICT, "This payment has already been decided.");
        OrderService.PayableOrder order = orders.lock((UUID) rows.getFirst().get("order_id"));
        if (!"payment_under_review".equals(order.status())) throw new ResponseStatusException(HttpStatus.CONFLICT, "This order isn't waiting for a payment decision.");
        return new Locked((UUID) rows.getFirst().get("id"), order);
    }

    private static String reason(String value, String message) {
        String text = value == null ? "" : value.strip();
        if (text.length() < 3 || text.length() > 250) throw bad(message);
        return text;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ManualPaymentReview map(ResultSet rs, int row) throws SQLException {
        return new ManualPaymentReview(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
            rs.getBigDecimal(6).toPlainString(), rs.getBigDecimal(7).toPlainString(), rs.getString(8), rs.getObject(9, LocalDate.class),
            rs.getString(10), rs.getTimestamp(11).toInstant(), rs.getBoolean(12), rs.getString(13), rs.getString(14),
            rs.getTimestamp(15) == null ? null : rs.getTimestamp(15).toInstant(), rs.getString(16),
            rs.getBigDecimal(17) == null ? null : rs.getBigDecimal(17).toPlainString());
    }
}
