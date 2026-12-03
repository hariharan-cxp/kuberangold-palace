package com.kuberangold.palace.order;

import com.kuberangold.palace.invoice.InvoiceService;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Packing, dispatch and delivery for released orders, in a fixed order: packing → packed → dispatched →
 * in transit → out for delivery → delivered, with delivery failures reattempted or returned to Palace.
 * Each step writes a customer-facing event; staff notes stay on the shipment events.
 */
@Service
public class FulfilmentService {
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final Map<String, Set<String>> NEXT = Map.of(
        "dispatched", Set.of("in_transit", "out_for_delivery", "delivered", "delivery_failed"),
        "in_transit", Set.of("out_for_delivery", "delivered", "delivery_failed"),
        "out_for_delivery", Set.of("in_transit", "delivered", "delivery_failed"),
        "delivery_failed", Set.of("in_transit", "returned_to_palace"));
    private final JdbcTemplate db;
    private final OrderService orders;
    private final InvoiceService invoices;
    private final com.kuberangold.palace.stock.StockService stock;
    private final com.kuberangold.palace.payment.RefundService refunds;

    FulfilmentService(JdbcTemplate db, OrderService orders, InvoiceService invoices, com.kuberangold.palace.stock.StockService stock,
            com.kuberangold.palace.payment.RefundService refunds) {
        this.db = db;
        this.orders = orders;
        this.invoices = invoices;
        this.stock = stock;
        this.refunds = refunds;
    }

    public record PackLine(String sku, List<String> huids) {}
    public record PackRequest(List<PackLine> lines, Boolean itemsMatch, Boolean hallmarkChecked, Boolean packagingSealed) {}
    public record DispatchRequest(String carrier, String trackingNumber, String trackingUrl, LocalDate expectedBy, String note) {}
    public record DeliveryUpdate(String status, String customerDetail, String note) {}

    @Transactional
    public void pack(String number, PackRequest request, String actor) {
        Locked order = lock(number);
        require(order, "packing", "Only orders being packed can be marked packed.");
        if (request == null || !Boolean.TRUE.equals(request.itemsMatch()) || !Boolean.TRUE.equals(request.hallmarkChecked())
                || !Boolean.TRUE.equals(request.packagingSealed())) {
            throw bad("Tick every item on the pack checklist.");
        }
        var quantities = db.queryForList("select sku, quantity from palace.customer_order_line where order_id = ?", order.id());
        for (PackLine line : request.lines() == null ? List.<PackLine>of() : request.lines()) {
            var match = quantities.stream().filter(q -> q.get("sku").equals(line.sku())).findFirst()
                .orElseThrow(() -> bad("This order has no item " + line.sku() + "."));
            List<String> huids = (line.huids() == null ? List.<String>of() : line.huids()).stream().map(h -> h == null ? "" : h.strip().toUpperCase())
                .filter(h -> !h.isEmpty()).toList();
            if (huids.size() > (Integer) match.get("quantity")) throw bad("Enter at most one HUID per piece for " + line.sku() + ".");
            for (String huid : huids) if (!huid.matches("[A-Z0-9]{6}")) throw bad("A HUID is 6 letters or digits, for example AB12CD.");
            db.update("update palace.customer_order_line set huids = ? where order_id = ? and sku = ?",
                toArray(huids), order.id(), line.sku());
        }
        db.update("update palace.customer_order set fulfilment_status = 'packed', packed_at = now(), packed_by = ?, updated_at = now(), customer_update_at = now() where id = ?",
            actor, order.id());
        orders.event(order.id(), "packed", "Your order is packed and will be dispatched soon.", actor);
    }

    @Transactional
    public void dispatch(String number, DispatchRequest request, String actor) {
        Locked order = lock(number);
        require(order, "packed", "Pack the order before dispatching it.");
        if (request == null) throw bad("Enter the shipping details.");
        String carrier = text(request.carrier(), 2, 60, "Enter the carrier, for example Blue Dart.");
        String tracking = text(request.trackingNumber(), 4, 40, "Enter the tracking (AWB) number.");
        String url = request.trackingUrl() == null ? "" : request.trackingUrl().strip();
        if (!url.isEmpty() && (!url.matches("https://[^\\s]{4,300}"))) throw bad("The tracking link must start with https://.");
        LocalDate today = com.kuberangold.palace.common.DatabaseClock.today(db);
        if (request.expectedBy() == null || request.expectedBy().isBefore(today) || request.expectedBy().isAfter(today.plusDays(30))) {
            throw bad("Choose an expected delivery date within the next 30 days.");
        }
        UUID shipment = db.queryForObject("""
            insert into palace.shipment (order_id, carrier, tracking_number, tracking_url, expected_by, dispatched_by) values (?, ?, ?, ?, ?, ?) returning id
            """, UUID.class, order.id(), carrier, tracking, url.isEmpty() ? null : url, request.expectedBy(), actor);
        String detail = "Dispatched with " + carrier + " · tracking " + tracking;
        db.update("insert into palace.shipment_event (shipment_id, status, customer_detail, staff_note, actor) values (?, 'dispatched', ?, ?, ?)",
            shipment, detail, note(request.note()), actor);
        db.update("update palace.customer_order set fulfilment_status = 'dispatched', updated_at = now(), customer_update_at = now() where id = ?", order.id());
        orders.event(order.id(), "dispatched", detail, actor);
        invoices.issue(order.id());
    }

    @Transactional
    public void update(String number, DeliveryUpdate request, String actor) {
        Locked order = lock(number);
        if (request == null || request.status() == null) throw bad("Choose the delivery status.");
        String next = request.status();
        Set<String> allowed = NEXT.getOrDefault(order.fulfilment() == null ? "" : order.fulfilment(), Set.of());
        if (!"paid".equals(order.status()) || !allowed.contains(next)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This order can't move from " + label(order.fulfilment()) + " to " + label(next) + ".");
        }
        String detail = switch (next) {
            case "in_transit" -> "delivery_failed".equals(order.fulfilment()) ? "We'll try delivering again." : "Your parcel is on its way.";
            case "out_for_delivery" -> "Your parcel is out for delivery today.";
            case "delivered" -> "Delivered. We hope you love it.";
            case "returned_to_palace" -> "We couldn't deliver your parcel, so it came back to us. A full refund has started.";
            default -> text(request.customerDetail(), 3, 200, "Give the reason the customer will see, for example: nobody was available at the address.");
        };
        UUID shipment = db.queryForObject("select id from palace.shipment where order_id = ?", UUID.class, order.id());
        db.update("insert into palace.shipment_event (shipment_id, status, customer_detail, staff_note, actor) values (?, ?, ?, ?, ?)",
            shipment, next, detail, note(request.note()), actor);
        db.update("""
            update palace.customer_order set fulfilment_status = ?, delivered_at = case when ? = 'delivered' then now() else delivered_at end,
                updated_at = now(), customer_update_at = now() where id = ?
            """, next, next, order.id());
        orders.event(order.id(), "delivery_failed".equals(order.fulfilment()) && "in_transit".equals(next) ? "reattempt" : next, detail, actor);
        if ("returned_to_palace".equals(next)) returnedToPalace(order.id(), note(request.note()), actor);
    }

    /** P7: an undeliverable parcel back at Palace is restocked and fully refunded, delivery fee included, like a cancellation. */
    private void returnedToPalace(UUID orderId, String note, String actor) {
        String number = db.queryForObject("select number from palace.customer_order where id = ?", String.class, orderId);
        var lines = db.queryForList("select sku, quantity from palace.customer_order_line where order_id = ? order by position", orderId);
        for (var line : lines) stock.move((String) line.get("sku"), (Integer) line.get("quantity"), "return_restock", number, "Parcel returned to Palace undelivered", actor);
        db.update("update palace.customer_order set stock_released_at = now() where id = ?", orderId);
        invoices.creditNote(orderId, null, lines.stream().map(l -> new InvoiceService.CreditLine((String) l.get("sku"), (Integer) l.get("quantity"))).toList(),
            true, "Parcel returned to Palace undelivered");
        UUID payment = refunds.paidPayment(orderId);
        java.math.BigDecimal paid = db.queryForObject("select amount from palace.payment where id = ?", java.math.BigDecimal.class, payment);
        refunds.create(payment, paid, "returned_to_palace", null, "Parcel returned to Palace undelivered" + (note == null ? "" : ": " + note), actor);
    }

    record Locked(UUID id, String status, String fulfilment) {}

    Locked lock(String number) {
        return db.query("select id, status, fulfilment_status from palace.customer_order where upper(number) = upper(?) for update",
            (rs, i) -> new Locked(rs.getObject(1, UUID.class), rs.getString(2), rs.getString(3)), number).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found."));
    }

    private static void require(Locked order, String fulfilment, String message) {
        if (!"paid".equals(order.status()) || !fulfilment.equals(order.fulfilment())) throw new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    static String label(String status) {
        return status == null ? "not released" : status.replace('_', ' ');
    }

    private java.sql.Array toArray(List<String> values) {
        return db.execute((java.sql.Connection c) -> c.createArrayOf("text", values.toArray()));
    }

    private static String note(String value) {
        String text = value == null ? "" : value.strip();
        if (text.length() > 250) throw bad("Keep the note under 250 characters.");
        return text.isEmpty() ? null : text;
    }

    private static String text(String value, int min, int max, String message) {
        String text = value == null ? "" : value.strip();
        if (text.length() < min || text.length() > max) throw bad(message);
        return text;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
