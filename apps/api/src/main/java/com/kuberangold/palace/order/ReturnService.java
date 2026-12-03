package com.kuberangold.palace.order;

import com.kuberangold.palace.invoice.InvoiceService;
import com.kuberangold.palace.payment.RefundService;
import com.kuberangold.palace.stock.StockService;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Returns within 7 days of delivery (D12), for some or all items (P1). Staff approve or reject, mark the pickup
 * (Palace pays for it, P3), then inspect each item: restock or write off. Inspection issues the credit note and
 * refunds the returned items' prices to the original payment method; the delivery fee is not refunded.
 */
@Service
public class ReturnService {
    public static final Duration WINDOW = Duration.ofDays(7);
    static final Map<String, String> REASONS = Map.of("wrong_size", "Wrong size", "not_as_described", "Not as described",
        "damaged", "Damaged on arrival", "changed_mind", "Changed my mind", "other", "Other");
    private final JdbcTemplate db;
    private final OrderService orders;
    private final StockService stock;
    private final RefundService refunds;
    private final InvoiceService invoices;

    ReturnService(JdbcTemplate db, OrderService orders, StockService stock, RefundService refunds, InvoiceService invoices) {
        this.db = db;
        this.orders = orders;
        this.stock = stock;
        this.refunds = refunds;
        this.invoices = invoices;
    }

    public record RequestLine(String sku, Integer quantity) {}
    public record ReturnRequest(List<RequestLine> lines, String reason, String note) {}
    public record Inspection(String sku, String disposition, String reason) {}
    public record InspectRequest(List<Inspection> lines) {}
    public record Line(String sku, String name, String size, String image, int quantity, String unitPrice, String disposition, String dispositionReason) {}
    public record OrderReturn(String reference, String orderNumber, String status, String reason, String note, String rejectionReason, Instant requestedAt,
            Instant decidedAt, String decidedBy, Instant pickedUpAt, Instant receivedAt, String inspectedBy, String amount, List<Line> lines,
            String creditNoteNumber, String refundReference, String refundStatus, String customerName, String customerReference) {}

    @Transactional
    public OrderReturn request(UUID customerId, String number, ReturnRequest request) {
        UUID orderId = orders.ownedOrderId(customerId, number);
        var order = db.queryForMap("select status, fulfilment_status, delivered_at from palace.customer_order where id = ? for update", orderId);
        Instant deliveredAt = order.get("delivered_at") == null ? null : ((java.sql.Timestamp) order.get("delivered_at")).toInstant();
        if (!"paid".equals(order.get("status")) || !"delivered".equals(order.get("fulfilment_status")) || deliveredAt == null) {
            throw conflict("Only delivered orders can be returned.");
        }
        if (com.kuberangold.palace.common.DatabaseClock.now(db).isAfter(deliveredAt.plus(WINDOW))) throw conflict("The 7-day return window for this order has ended.");
        if (Boolean.TRUE.equals(db.queryForObject("select exists (select 1 from palace.order_return where order_id = ? and status in ('requested', 'approved', 'picked_up'))",
                Boolean.class, orderId))) {
            throw conflict("A return for this order is already in progress.");
        }
        if (request == null || request.reason() == null || !REASONS.containsKey(request.reason())) throw bad("Choose a reason for the return.");
        String note = request.note() == null ? "" : request.note().strip();
        if (note.length() > 500) throw bad("Keep the note under 500 characters.");
        if ("other".equals(request.reason()) && note.length() < 3) throw bad("Tell us why you're returning it.");
        Map<String, Integer> returnable = returnable(orderId);
        Map<String, Integer> chosen = new HashMap<>();
        for (RequestLine line : request.lines() == null ? List.<RequestLine>of() : request.lines()) {
            if (line == null || line.quantity() == null || line.quantity() <= 0) continue;
            if (!returnable.containsKey(line.sku())) throw bad("This order has no item " + line.sku() + ".");
            chosen.merge(line.sku(), line.quantity(), Integer::sum);
        }
        if (chosen.isEmpty()) throw bad("Choose at least one item to return.");
        chosen.forEach((sku, quantity) -> {
            if (quantity > returnable.get(sku)) throw bad("You can return at most " + returnable.get(sku) + " of " + sku + ".");
        });
        UUID id = db.queryForObject("insert into palace.order_return (order_id, reason, note) values (?, ?, ?) returning id", UUID.class,
            orderId, request.reason(), note.isEmpty() ? null : note);
        chosen.forEach((sku, quantity) -> db.update("""
            insert into palace.order_return_line (return_id, sku, quantity, unit_price)
            select ?, ?, ?, unit_price from palace.customer_order_line where order_id = ? and sku = ?
            """, id, sku, quantity, orderId, sku));
        String reference = reference(id);
        orders.event(orderId, "return_requested", "Return " + reference + " requested: " + REASONS.get(request.reason()) + ".", "customer");
        return get(reference);
    }

    @Transactional
    public OrderReturn approve(String reference, String actor) {
        Locked r = lock(reference, "requested", "Only a requested return can be approved.");
        db.update("update palace.order_return set status = 'approved', decided_at = now(), decided_by = ?, updated_at = now() where id = ?", actor, r.id());
        customerEvent(r, "return_approved", "Return " + r.reference() + " approved. We'll arrange a free pickup.", actor);
        return get(reference);
    }

    @Transactional
    public OrderReturn reject(String reference, String reason, String actor) {
        Locked r = lock(reference, "requested", "Only a requested return can be rejected.");
        String text = reason == null ? "" : reason.strip();
        if (text.length() < 3 || text.length() > 250) throw bad("Give the reason the customer will see (up to 250 characters).");
        db.update("update palace.order_return set status = 'rejected', rejection_reason = ?, decided_at = now(), decided_by = ?, updated_at = now() where id = ?",
            text, actor, r.id());
        customerEvent(r, "return_rejected", "Return " + r.reference() + " not accepted: " + text, actor);
        return get(reference);
    }

    @Transactional
    public OrderReturn pickedUp(String reference, String actor) {
        Locked r = lock(reference, "approved", "Approve the return before marking it picked up.");
        db.update("update palace.order_return set status = 'picked_up', picked_up_at = now(), updated_at = now() where id = ?", r.id());
        customerEvent(r, "return_picked_up", "Return " + r.reference() + " picked up.", actor);
        return get(reference);
    }

    /** Receive and inspect: restock or write off each line, issue the credit note, and refund the returned items. */
    @Transactional
    public OrderReturn inspect(String reference, InspectRequest request, String actor) {
        Locked r = lock(reference, "picked_up", "Mark the return picked up before inspecting it.");
        var lines = db.queryForList("select sku, quantity, unit_price from palace.order_return_line where return_id = ?", r.id());
        Map<String, Inspection> given = new HashMap<>();
        for (Inspection line : request == null || request.lines() == null ? List.<Inspection>of() : request.lines()) given.put(line.sku(), line);
        BigDecimal amount = BigDecimal.ZERO;
        List<InvoiceService.CreditLine> credited = new ArrayList<>();
        for (var line : lines) {
            String sku = (String) line.get("sku");
            int quantity = (Integer) line.get("quantity");
            Inspection inspection = given.get(sku);
            if (inspection == null || (!"restock".equals(inspection.disposition()) && !"write_off".equals(inspection.disposition()))) {
                throw bad("Choose Restock or Write off for " + sku + ".");
            }
            String why = inspection.reason() == null ? "" : inspection.reason().strip();
            if ("write_off".equals(inspection.disposition()) && (why.length() < 3 || why.length() > 250)) throw bad("Give the reason for writing off " + sku + ".");
            db.update("update palace.order_return_line set disposition = ?, disposition_reason = ? where return_id = ? and sku = ?",
                inspection.disposition(), why.isEmpty() ? null : why, r.id(), sku);
            if ("restock".equals(inspection.disposition())) stock.move(sku, quantity, "return_restock", r.reference(), "Customer return " + r.reference() + " restocked", actor);
            amount = amount.add(((BigDecimal) line.get("unit_price")).multiply(BigDecimal.valueOf(quantity)));
            credited.add(new InvoiceService.CreditLine(sku, quantity));
        }
        db.update("update palace.order_return set status = 'received', received_at = now(), inspected_by = ?, updated_at = now() where id = ?", actor, r.id());
        invoices.creditNote(r.orderId(), r.id(), credited, false, "Customer return " + r.reference());
        String refund = refunds.create(refunds.paidPayment(r.orderId()), amount, "return", r.id(), "Customer return " + r.reference(), actor);
        customerEvent(r, "return_received", "Return " + r.reference() + " received. Refund " + refund + " of ₹" + amount.toPlainString() + " started.", actor);
        return get(reference);
    }

    public OrderReturn get(String reference) {
        return list("r.reference = upper(?)", List.of(reference == null ? "" : reference.strip())).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Return not found."));
    }

    public List<OrderReturn> forOrder(UUID orderId) {
        return list("r.order_id = ?", List.of(orderId));
    }

    /** Staff queue. state: requested, approved, picked_up, or closed (received or rejected). */
    public List<OrderReturn> queue(String state, String query) {
        String where = switch (state == null ? "" : state) {
            case "approved" -> "r.status = 'approved'";
            case "picked_up" -> "r.status = 'picked_up'";
            case "closed" -> "r.status in ('received', 'rejected')";
            default -> "r.status = 'requested'";
        };
        String text = query == null ? "" : query.strip();
        String like = "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return list(where + " and (? = '' or r.reference ilike ? or o.number ilike ? or c.reference ilike ? or c.full_name ilike ?)", List.of(text, like, like, like, like));
    }

    /** When the oldest open request was made, and when the oldest return awaiting inspection was picked up. */
    public Map<String, java.time.Instant> oldest() {
        Map<String, java.time.Instant> oldest = new java.util.HashMap<>();
        db.query("select (select min(requested_at) from palace.order_return where status = 'requested'), "
                + "(select min(picked_up_at) from palace.order_return where status = 'picked_up')", rs -> {
            if (rs.getTimestamp(1) != null) oldest.put("requested", rs.getTimestamp(1).toInstant());
            if (rs.getTimestamp(2) != null) oldest.put("picked_up", rs.getTimestamp(2).toInstant());
        });
        return oldest;
    }

    public Map<String, Long> counts() {
        return db.queryForObject("""
            select count(*) filter (where status = 'requested'), count(*) filter (where status = 'approved'), count(*) filter (where status = 'picked_up')
            from palace.order_return
            """, (rs, i) -> Map.of("requested", rs.getLong(1), "approved", rs.getLong(2), "picked_up", rs.getLong(3)));
    }

    /** What's left to return per SKU: ordered, less anything in a return that wasn't rejected. */
    Map<String, Integer> returnable(UUID orderId) {
        Map<String, Integer> left = new HashMap<>();
        db.query("""
            select l.sku, l.quantity - coalesce((select sum(rl.quantity) from palace.order_return_line rl join palace.order_return r on r.id = rl.return_id
                where r.order_id = l.order_id and r.status <> 'rejected' and rl.sku = l.sku), 0)
            from palace.customer_order_line l where l.order_id = ?
            """, rs -> { left.put(rs.getString(1), rs.getInt(2)); }, orderId);
        return left;
    }

    private List<OrderReturn> list(String where, List<Object> args) {
        List<OrderReturn> returns = db.query("""
            select r.id, r.reference, o.number, r.status, r.reason, r.note, r.rejection_reason, r.requested_at, r.decided_at, r.decided_by, r.picked_up_at,
                r.received_at, r.inspected_by, (select coalesce(sum(quantity * unit_price), 0) from palace.order_return_line where return_id = r.id),
                (select number from palace.credit_note where return_id = r.id), f.reference, f.status, coalesce(c.full_name, o.shipping_address->>'fullName'), c.reference,
                r.order_id
            from palace.order_return r join palace.customer_order o on o.id = r.order_id join palace.customer c on c.id = o.customer_id
            left join palace.refund f on f.return_id = r.id
            """ + " where " + where + " order by r.requested_at desc limit 200",
            (rs, i) -> new OrderReturn(rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5), rs.getString(6), rs.getString(7), ts(rs.getTimestamp(8)),
                ts(rs.getTimestamp(9)), rs.getString(10), ts(rs.getTimestamp(11)), ts(rs.getTimestamp(12)), rs.getString(13), rs.getBigDecimal(14).toPlainString(),
                lines(rs.getObject(1, UUID.class), rs.getObject(20, UUID.class)), rs.getString(15), rs.getString(16), rs.getString(17), rs.getString(18), rs.getString(19)),
            args.toArray());
        return returns;
    }

    private List<Line> lines(UUID returnId, UUID orderId) {
        return db.query("""
            select rl.sku, l.product_name, l.variant_label, l.image, rl.quantity, rl.unit_price, rl.disposition, rl.disposition_reason
            from palace.order_return_line rl join palace.customer_order_line l on l.order_id = ? and l.sku = rl.sku where rl.return_id = ? order by l.position
            """, (rs, i) -> new Line(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getInt(5), rs.getBigDecimal(6).toPlainString(),
                rs.getString(7), rs.getString(8)), orderId, returnId);
    }

    record Locked(UUID id, UUID orderId, String reference) {}

    private Locked lock(String reference, String status, String message) {
        var row = db.query("select id, order_id, reference, status from palace.order_return where reference = upper(?) for update",
            (rs, i) -> new Object[] { rs.getObject(1, UUID.class), rs.getObject(2, UUID.class), rs.getString(3), rs.getString(4) },
            reference == null ? "" : reference.strip()).stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Return not found."));
        if (!status.equals(row[3])) throw conflict(message);
        return new Locked((UUID) row[0], (UUID) row[1], (String) row[2]);
    }

    private void customerEvent(Locked r, String type, String detail, String actor) {
        orders.event(r.orderId(), type, detail, actor);
        db.update("update palace.customer_order set customer_update_at = now() where id = ?", r.orderId());
    }

    private String reference(UUID id) {
        return db.queryForObject("select reference from palace.order_return where id = ?", String.class, id);
    }

    private static Instant ts(java.sql.Timestamp value) {
        return value == null ? null : value.toInstant();
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
