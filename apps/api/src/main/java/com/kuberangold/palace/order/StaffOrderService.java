package com.kuberangold.palace.order;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** Staff → Orders: lists by stage and the full history of one order. */
@Service
public class StaffOrderService {
    private static final String STATUS = """
        case when o.status in ('pending_payment', 'payment_failed') and o.reserved_until < now()
            and not exists (select 1 from palace.payment p where p.order_id = o.id and p.status = 'pending' and p.hold_until > now())
        then 'expired' else o.status end""";
    private static final String DELAYED = "(o.fulfilment_status in ('dispatched', 'in_transit', 'out_for_delivery') and exists (select 1 from palace.shipment s where s.order_id = o.id and s.expected_by < (now() at time zone 'Asia/Kolkata')::date))";
    // Stage filters shared by the Orders tabs, their counts and the Overview, so a number always matches its list.
    // Each is parenthesised: Java text blocks drop trailing spaces, so "where " + filter must still read as valid SQL.
    private static final String READY = "(o.status = 'paid' and o.released_at is null)";
    private static final String PACK = "(o.status = 'paid' and o.fulfilment_status = 'packing')";
    private static final String DISPATCH = "(o.status = 'paid' and o.fulfilment_status = 'packed')";
    private static final String PROBLEMS = "(o.status = 'paid' and (o.fulfilment_status = 'delivery_failed' or " + DELAYED + "))";
    /** A staff email as the person's name, when the staff member is known; anything else (customer, system) as it is. */
    static String name(String column) {
        return "coalesce((select s.full_name from palace.staff s where s.email = " + column + "), " + column + ")";
    }
    private static final String METHOD = "(select p.method from palace.payment p where p.order_id = o.id order by (p.status = 'succeeded') desc, p.created_at desc limit 1)";
    private final JdbcTemplate db;
    private final OrderService orders;

    StaffOrderService(JdbcTemplate db, OrderService orders) {
        this.db = db;
        this.orders = orders;
    }

    public record CustomerInfo(String reference, String name, String mobile) {}
    public record PaymentRow(String reference, String method, String status, String amount, String instrument, String failureReason,
            Instant createdAt, Instant settledAt, boolean needsRefund, String utr, String decision, String decidedBy, String decisionReason,
            String providerReference) {}
    public record MovementRow(String sku, int change, int stockAfter, String kind, String actor, Instant createdAt) {}
    public record Release(Instant at, String by, String note) {}
    public record HistoryRow(String type, String detail, String actor, Instant createdAt) {}
    public record ShipmentEventRow(String status, String customerDetail, String staffNote, String actor, Instant createdAt) {}
    public record Packing(Instant packedAt, String packedBy, java.util.Map<String, List<String>> huids) {}
    /** A private staff note on the order. authorName is the writer's name. */
    public record Note(String body, String author, String authorName, Instant createdAt) {}
    public record Detail(CustomerOrder order, CustomerInfo customer, List<PaymentRow> payments, List<MovementRow> stock, Release release, List<HistoryRow> history,
            Packing packing, List<ShipmentEventRow> shipmentEvents, boolean delayed, List<Note> notes) {}

    List<StaffOrderRow> list(String stage, String query) {
        return list(stage, query, null, null, "", 200);
    }

    /**
     * Orders at a stage, optionally placed between from and to (India dates, both included) and paid by one method, newest
     * first after the ones waiting for release. limit is capped at 5000 (the CSV export).
     */
    List<StaffOrderRow> list(String stage, String query, java.time.LocalDate from, java.time.LocalDate to, String method, int limit) {
        String where = switch (stage == null ? "" : stage) {
            case "ready" -> READY;
            case "released" -> "o.released_at is not null";
            case "pack" -> PACK;
            case "dispatch" -> DISPATCH;
            case "transit" -> "o.status = 'paid' and o.fulfilment_status in ('dispatched', 'in_transit', 'out_for_delivery')";
            case "problems" -> PROBLEMS;
            case "delivered" -> "o.fulfilment_status = 'delivered'";
            case "cancelled" -> "o.status = 'cancelled'";
            case "awaiting" -> STATUS + " in ('pending_payment', 'payment_failed')";
            case "review" -> "o.status = 'payment_under_review'";
            case "closed" -> STATUS + " in ('expired', 'payment_rejected', 'cancelled')";
            case "refund" -> "exists (select 1 from palace.payment p where p.order_id = o.id and p.needs_refund)";
            default -> "true";
        };
        // Dates and method come from fixed formats only (LocalDate, a known method), so they are safe to write into the filter.
        if (from != null) where = "(" + where + ") and o.placed_at >= '" + from + "'::date::timestamp at time zone 'Asia/Kolkata'";
        if (to != null) where = "(" + where + ") and o.placed_at < '" + to.plusDays(1) + "'::date::timestamp at time zone 'Asia/Kolkata'";
        if (method != null && List.of("card", "upi", "netbanking", "manual", "wallet").contains(method)) where = "(" + where + ") and " + METHOD + " = '" + method + "'";
        return rows(where, "case when o.status = 'paid' and o.released_at is null then 0 else 1 end, o.placed_at desc", Math.max(1, Math.min(limit, 5000)), query);
    }

    /** The latest orders by placed time, newest first (number breaks ties), for the staff Overview. */
    public List<StaffOrderRow> recent(int limit) {
        return rows("true", "o.placed_at desc, o.number desc", limit, "");
    }

    private List<StaffOrderRow> rows(String where, String order, int limit, String query) {
        String text = query == null ? "" : query.strip();
        String like = "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return db.query("select o.number, " + STATUS + """
                , o.placed_at, c.reference, coalesce(c.full_name, o.shipping_address->>'fullName'), '••••••' || right(c.mobile, 4), o.amount_payable,
                (select coalesce(sum(quantity), 0) from palace.customer_order_line l where l.order_id = o.id),
                """ + METHOD + """
                , o.released_at, exists (select 1 from palace.payment p where p.order_id = o.id and p.needs_refund),
                o.fulfilment_status, """ + DELAYED + """
                , (select l.image from palace.customer_order_line l where l.order_id = o.id order by l.position limit 1),
                o.item_total, o.delivery_fee, o.tax_total, o.shipping_address->>'pin', o.shipping_address->>'state',
                (select i.number from palace.invoice i where i.order_id = o.id limit 1)
            from palace.customer_order o join palace.customer c on c.id = o.customer_id
            where (""" + where + ")" + """
             and (? = '' or o.number ilike ? or c.reference ilike ? or c.full_name ilike ? or o.shipping_address->>'fullName' ilike ?
                or exists (select 1 from palace.customer_order_line l where l.order_id = o.id and l.sku ilike ?))
            """ + " order by " + order + " limit " + limit, (rs, i) -> new StaffOrderRow(rs.getString(1), rs.getString(2), rs.getTimestamp(3).toInstant(), rs.getString(4), rs.getString(5),
                rs.getString(6), rs.getBigDecimal(7).toPlainString(), rs.getInt(8), rs.getString(9), instant(rs.getTimestamp(10)), rs.getBoolean(11),
                rs.getString(12), rs.getBoolean(13), rs.getString(14), rs.getBigDecimal(15).toPlainString(), rs.getBigDecimal(16).toPlainString(),
                rs.getBigDecimal(17).toPlainString(), rs.getString(18), rs.getString(19), rs.getString(20)),
            text, like, like, like, like, like);
    }

    /** Stage counts with the same filters as the Orders tabs: ready, pack, dispatch and problems. */
    public java.util.Map<String, Long> counts() {
        return db.queryForObject("select count(*) filter (where " + READY + "), count(*) filter (where " + PACK + "), count(*) filter (where "
                + DISPATCH + "), count(*) filter (where " + PROBLEMS + ") from palace.customer_order o",
            (rs, i) -> java.util.Map.of("ready", rs.getLong(1), "pack", rs.getLong(2), "dispatch", rs.getLong(3), "problems", rs.getLong(4)));
    }

    /**
     * When the longest-waiting order in each stage started waiting: ready since its payment was confirmed, pack since release,
     * dispatch since packing, and a problem since the delivery failed or, for a late order, since its expected delivery date.
     * A stage with no orders is left out.
     */
    public java.util.Map<String, Instant> oldest() {
        java.util.Map<String, Instant> oldest = new java.util.HashMap<>();
        db.query("""
            select (select min(p.settled_at) from palace.customer_order o join palace.payment p on p.order_id = o.id
                    where p.status = 'succeeded' and not p.needs_refund and """ + READY + """
                ),
                (select min(o.released_at) from palace.customer_order o where """ + PACK + """
                ),
                (select min(o.packed_at) from palace.customer_order o where """ + DISPATCH + """
                ),
                (select min(coalesce(
                    (select max(e.created_at) from palace.customer_order_event e where e.order_id = o.id and e.type = 'delivery_failed'),
                    (select min(s.expected_by)::timestamp at time zone 'Asia/Kolkata' from palace.shipment s where s.order_id = o.id)))
                    from palace.customer_order o where """ + PROBLEMS + """
                )
            """, rs -> {
                String[] keys = {"ready", "pack", "dispatch", "problems"};
                for (int i = 0; i < keys.length; i++) {
                    java.sql.Timestamp at = rs.getTimestamp(i + 1);
                    if (at != null) oldest.put(keys[i], at.toInstant());
                }
            });
        return oldest;
    }

    long readyCount() {
        return db.queryForObject("select count(*) from palace.customer_order where status = 'paid' and released_at is null", Long.class);
    }

    Detail detail(String number) {
        CustomerOrder order = orders.forStaff(number);
        CustomerInfo customer = db.queryForObject("""
            select c.reference, coalesce(c.full_name, o.shipping_address->>'fullName'), '••••••' || right(c.mobile, 4)
            from palace.customer_order o join palace.customer c on c.id = o.customer_id where o.number = ?
            """, (rs, i) -> new CustomerInfo(rs.getString(1), rs.getString(2), rs.getString(3)), order.number());
        List<PaymentRow> payments = db.query("""
            select p.reference, p.method, p.status, p.amount, p.instrument, p.failure_reason, p.created_at, p.settled_at, p.needs_refund,
                m.utr, m.decision, """ + name("m.decided_by") + """
                , m.decision_reason, p.provider_reference
            from palace.payment p join palace.customer_order o on o.id = p.order_id left join palace.manual_payment m on m.payment_id = p.id
            where o.number = ? order by p.created_at desc
            """, (rs, i) -> new PaymentRow(rs.getString(1), rs.getString(2), rs.getString(3), rs.getBigDecimal(4).toPlainString(), rs.getString(5),
                rs.getString(6), rs.getTimestamp(7).toInstant(), instant(rs.getTimestamp(8)), rs.getBoolean(9), rs.getString(10), rs.getString(11),
                rs.getString(12), rs.getString(13), rs.getString(14)), order.number());
        List<MovementRow> stock = db.query("""
            select sku, change, stock_after, kind, """ + name("actor") + """
                , created_at from palace.stock_movement where reference = ? order by id
            """, (rs, i) -> new MovementRow(rs.getString(1), rs.getInt(2), rs.getInt(3), rs.getString(4), rs.getString(5), rs.getTimestamp(6).toInstant()),
            order.number());
        Release release = db.queryForObject("select released_at, " + name("released_by") + ", release_note from palace.customer_order where number = ?",
            (rs, i) -> rs.getTimestamp(1) == null ? null : new Release(rs.getTimestamp(1).toInstant(), rs.getString(2), rs.getString(3)), order.number());
        List<HistoryRow> history = db.query("""
            select e.type, e.detail, """ + name("e.actor") + """
                , e.created_at from palace.customer_order_event e join palace.customer_order o on o.id = e.order_id
            where o.number = ? order by e.id
            """, (rs, i) -> new HistoryRow(rs.getString(1), rs.getString(2), rs.getString(3), rs.getTimestamp(4).toInstant()), order.number());
        java.util.Map<String, List<String>> huids = new java.util.LinkedHashMap<>();
        db.query("select l.sku, l.huids from palace.customer_order_line l join palace.customer_order o on o.id = l.order_id where o.number = ? order by l.position",
            rs -> { huids.put(rs.getString(1), java.util.Arrays.asList((String[]) rs.getArray(2).getArray())); }, order.number());
        Packing packing = db.queryForObject("select packed_at, " + name("packed_by") + " from palace.customer_order where number = ?",
            (rs, i) -> new Packing(instant(rs.getTimestamp(1)), rs.getString(2), huids), order.number());
        List<ShipmentEventRow> shipmentEvents = db.query("""
            select e.status, e.customer_detail, e.staff_note, """ + name("e.actor") + """
                , e.created_at from palace.shipment_event e join palace.shipment s on s.id = e.shipment_id
            join palace.customer_order o on o.id = s.order_id where o.number = ? order by e.id
            """, (rs, i) -> new ShipmentEventRow(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getTimestamp(5).toInstant()), order.number());
        boolean delayed = Boolean.TRUE.equals(db.queryForObject("select " + DELAYED + " from palace.customer_order o where o.number = ?", Boolean.class, order.number()));
        List<Note> notes = db.query("""
            select n.body, n.author, """ + name("n.author") + """
                , n.created_at from palace.order_note n join palace.customer_order o on o.id = n.order_id where o.number = ? order by n.id desc
            """, (rs, i) -> new Note(rs.getString(1), rs.getString(2), rs.getString(3), rs.getTimestamp(4).toInstant()), order.number());
        return new Detail(order, customer, payments, stock, release, history, packing, shipmentEvents, delayed, notes);
    }

    /** Adds a private staff note to an order. */
    void addNote(String number, String rawBody, String actor) {
        String body = rawBody == null ? "" : rawBody.strip();
        if (body.isEmpty() || body.length() > 1000) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST, "Write a note of up to 1,000 characters.");
        }
        db.update("insert into palace.order_note (order_id, body, author) values (?, ?, ?)", orders.idFor(number), body, actor);
    }

    private static Instant instant(Timestamp value) {
        return value == null ? null : value.toInstant();
    }
}
