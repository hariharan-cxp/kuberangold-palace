package com.kuberangold.palace.order;

import com.kuberangold.palace.checkout.CheckoutQuoteService;
import com.kuberangold.palace.customer.CustomerAddress;
import com.kuberangold.palace.customer.CustomerAddressService;
import com.kuberangold.palace.stock.StockService;
import java.sql.Array;
import java.sql.SQLException;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

/**
 * Places orders from checkout quotes and holds their stock for {@value #HOLD_MINUTES} minutes.
 * <ul>
 * <li>The same quote always gives the same order, so a repeated click or retry never double-reserves.</li>
 * <li>Stock is reserved through the stock ledger in the same transaction; two customers can't both get the last item.</li>
 * <li>A customer has one open checkout at a time: placing a new order releases their other unpaid orders.</li>
 * <li>An order not paid before its hold ends is expired and its stock released (by {@link OrderExpiryJob}, or
 * on the next read).</li>
 * </ul>
 */
@Service
public class OrderService {
    static final int HOLD_MINUTES = 15;
    private static final List<String> OPEN = List.of("pending_payment", "payment_failed");

    private final JdbcTemplate db;
    private final CheckoutQuoteService quotes;
    private final CustomerAddressService addresses;
    private final StockService stock;
    private final ObjectMapper json;

    private final com.kuberangold.palace.payment.RefundService refunds;
    private final org.springframework.beans.factory.ObjectProvider<ReturnService> returns;

    OrderService(JdbcTemplate db, CheckoutQuoteService quotes, CustomerAddressService addresses, StockService stock, ObjectMapper json,
            com.kuberangold.palace.payment.RefundService refunds, org.springframework.beans.factory.ObjectProvider<ReturnService> returns) {
        this.refunds = refunds;
        this.returns = returns;
        this.db = db;
        this.quotes = quotes;
        this.addresses = addresses;
        this.stock = stock;
        this.json = json;
    }

    /** Either the placed order, or the reasons the quote is out of date (the customer reviews a fresh total). */
    public record PlaceResult(CustomerOrder order, List<String> staleReasons) {}

    @Transactional
    public PlaceResult place(UUID customerId, UUID quoteId, boolean billingSameAsShipping, UUID billingAddressId) {
        if (quoteId == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Review your order total first.");
        db.queryForList("select id from palace.customer where id = ? for update", UUID.class, customerId);
        List<String> existing = db.queryForList("select number from palace.customer_order where quote_id = ? and customer_id = ?",
            String.class, quoteId, customerId);
        if (!existing.isEmpty()) return new PlaceResult(get(customerId, existing.getFirst()), List.of());

        CheckoutQuoteService.QuoteCheck check = quotes.check(customerId, quoteId);
        if (check.stale()) return new PlaceResult(null, check.reasons());
        CustomerAddress shipping = check.quote().address();
        CustomerAddress billing = billingSameAsShipping ? shipping : billingAddress(customerId, billingAddressId);

        for (String other : db.queryForList("""
                select number from palace.customer_order where customer_id = ? and status in ('pending_payment', 'payment_failed')
                """, String.class, customerId)) {
            close(other, "expired", "replaced", "You started a new checkout, so this order's items were released.", "customer");
        }

        var row = db.queryForMap("""
            insert into palace.customer_order (customer_id, quote_id, status, item_total, delivery_fee, tax_total, amount_payable,
                prices_include_tax, shipping_address, billing_address, reserved_until)
            select customer_id, id, 'pending_payment', item_total, delivery_fee, tax_total, amount_payable, prices_include_tax,
                ?::jsonb, ?::jsonb, now() + make_interval(mins => ?)
            from palace.checkout_quote where id = ? and customer_id = ?
            returning id, number
            """, json.writeValueAsString(shipping), json.writeValueAsString(billing), HOLD_MINUTES, quoteId, customerId);
        UUID orderId = (UUID) row.get("id");
        String number = (String) row.get("number");
        db.update("""
            insert into palace.customer_order_line (order_id, position, sku, product_slug, product_name, variant_label, image,
                unit_price, quantity, line_total)
            select ?, l.position, l.sku, l.product_slug, l.product_name, l.variant_label, p.details->'media'->0->>'url',
                l.unit_price, l.quantity, l.line_total
            from palace.checkout_quote_line l left join palace.product p on p.slug = l.product_slug where l.quote_id = ?
            """, orderId, quoteId);
        for (CustomerOrder.Line line : lines(orderId)) {
            try {
                stock.move(line.sku(), -line.quantity(), "reserve", number, "Reserved for order", "customer");
            } catch (ResponseStatusException exception) {
                if (exception.getStatusCode() != HttpStatus.CONFLICT) throw exception;
                // Someone else reserved the last units between the quote check and now; the whole order rolls back.
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Sorry, " + line.name() + " just sold out. Your bag is unchanged; review it and try again.");
            }
        }
        event(orderId, "placed", "Items reserved for " + HOLD_MINUTES + " minutes.", "customer");
        return new PlaceResult(get(customerId, number), List.of());
    }

    /** The customer's own order, or 404. An order whose hold has run out is expired first. */
    @Transactional
    public CustomerOrder get(UUID customerId, String number) {
        UUID id = db.queryForList("select id from palace.customer_order where upper(number) = upper(?) and customer_id = ?",
            UUID.class, number, customerId).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found."));
        expireIfDue(id);
        CustomerOrder order = load(id);
        // Opening the order clears its "New update" badge; this response still reports it.
        db.update("update palace.customer_order set customer_seen_at = now() where id = ?", id);
        return order;
    }

    public List<OrderSummary> list(UUID customerId) {
        return db.query("""
            select o.number, case when o.status in ('pending_payment', 'payment_failed') and o.reserved_until < now() then 'expired' else o.status end,
                o.placed_at, o.reserved_until, o.amount_payable,
                (select coalesce(sum(quantity), 0) from palace.customer_order_line l where l.order_id = o.id),
                array(select l.image from palace.customer_order_line l where l.order_id = o.id and l.image is not null order by l.position limit 4),
                array(select l.product_name from palace.customer_order_line l where l.order_id = o.id order by l.position), o.released_at,
                o.fulfilment_status, coalesce(o.customer_update_at > coalesce(o.customer_seen_at, '-infinity'), false)
            from palace.customer_order o where o.customer_id = ? order by o.placed_at desc limit 100
            """, (rs, i) -> new OrderSummary(rs.getString(1), rs.getString(2), rs.getTimestamp(3).toInstant(), instant(rs.getTimestamp(4)),
                rs.getBigDecimal(5).toPlainString(), rs.getInt(6), strings(rs.getArray(7)), strings(rs.getArray(8)), instant(rs.getTimestamp(9)),
                rs.getString(10), rs.getBoolean(11)), customerId);
    }

    /** Expires one order if its hold has ended. Returns true when it released stock. */
    @Transactional
    public boolean expireIfDue(UUID orderId) {
        List<String> due = db.queryForList("""
            select number from palace.customer_order where id = ? and status in ('pending_payment', 'payment_failed')
                and reserved_until < now() and not exists (select 1 from palace.payment p where p.order_id = customer_order.id and p.status = 'pending' and p.hold_until > now()) for update
            """, String.class, orderId);
        if (due.isEmpty()) return false;
        close(due.getFirst(), "expired", "expired", "Payment wasn't completed in time, so the items were released.", "system");
        return true;
    }

    List<UUID> dueForExpiry(int limit) {
        return db.queryForList("""
            select id from palace.customer_order where status in ('pending_payment', 'payment_failed') and reserved_until < now() and not exists (select 1 from palace.payment p where p.order_id = customer_order.id and p.status = 'pending' and p.hold_until > now())
            order by reserved_until limit ?
            """, UUID.class, limit);
    }

    /** An order locked for a payment change. open means payment can still be taken against its reservation. */
    public record PayableOrder(UUID id, String number, UUID customerId, java.math.BigDecimal amount, String status, Instant reservedUntil) {
        public boolean open() {
            return OPEN.contains(status);
        }
    }

    /**
     * Locks the customer's order so a payment can start. Refuses orders that are paid, under review or expired,
     * and expires one whose hold has just run out.
     */
    @Transactional
    public PayableOrder lockForPayment(UUID customerId, String number) {
        UUID id = db.queryForList("select id from palace.customer_order where upper(number) = upper(?) and customer_id = ?",
            UUID.class, number, customerId).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found."));
        expireIfDue(id);
        PayableOrder order = lock(id);
        switch (order.status()) {
            case "paid" -> throw new ResponseStatusException(HttpStatus.CONFLICT, "This order is already paid.");
            case "payment_under_review" -> throw new ResponseStatusException(HttpStatus.CONFLICT, "Your payment for this order is being checked.");
            case "expired", "cancelled" -> throw new ResponseStatusException(HttpStatus.CONFLICT, "This order has expired. Go back to your bag to order again.");
            default -> { }
        }
        return order;
    }

    @Transactional
    public PayableOrder lock(UUID orderId) {
        return db.queryForObject("""
            select id, number, customer_id, amount_payable, status, reserved_until from palace.customer_order where id = ? for update
            """, (rs, i) -> new PayableOrder(rs.getObject(1, UUID.class), rs.getString(2), rs.getObject(3, UUID.class), rs.getBigDecimal(4),
                rs.getString(5), instant(rs.getTimestamp(6))), orderId);
    }

    /** Payment confirmed: the reservation becomes the sale and the ordered items leave the customer's bag. */
    @Transactional
    public void markPaid(PayableOrder order, String paymentReference, String method) {
        markPaid(order, paymentReference, method, "system");
    }

    @Transactional
    public void markPaid(PayableOrder order, String paymentReference, String method, String actor) {
        db.update("update palace.customer_order set status = 'paid', reserved_until = null, updated_at = now() where id = ?", order.id());
        event(order.id(), "payment_confirmed", method + " · " + paymentReference, actor);
        db.update("""
            delete from palace.bag_line b using palace.bag g, palace.customer_order_line l
            where b.bag_id = g.id and g.customer_id = ? and l.order_id = ? and l.sku = b.sku and b.quantity <= l.quantity
            """, order.customerId(), order.id());
        db.update("""
            update palace.bag_line b set quantity = b.quantity - l.quantity from palace.bag g, palace.customer_order_line l
            where b.bag_id = g.id and g.customer_id = ? and l.order_id = ? and l.sku = b.sku
            """, order.customerId(), order.id());
    }

    /** A Manual payment was submitted: the items stay reserved until staff decide, with no expiry. */
    @Transactional
    public void markUnderReview(PayableOrder order, String detail) {
        db.update("update palace.customer_order set status = 'payment_under_review', reserved_until = null, updated_at = now() where id = ?", order.id());
        event(order.id(), "payment_submitted", detail, "customer");
    }

    /** Staff rejected the Manual payment: the order ends as "Payment not received" and its stock goes back. */
    @Transactional
    public void markPaymentRejected(PayableOrder order, String detail, String actor) {
        if (!"payment_under_review".equals(order.status())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This order isn't waiting for a payment decision.");
        }
        for (CustomerOrder.Line line : lines(order.id())) {
            stock.move(line.sku(), line.quantity(), "release", order.number(), "Released: manual payment rejected", actor);
        }
        db.update("update palace.customer_order set status = 'payment_rejected', stock_released_at = now(), updated_at = now() where id = ?", order.id());
        event(order.id(), "payment_rejected", detail, actor);
    }

    @Transactional
    public void markAwaitingPayment(PayableOrder order) {
        db.update("update palace.customer_order set status = 'pending_payment', updated_at = now() where id = ? and status = 'payment_failed'", order.id());
    }

    /** A payment attempt failed. The order keeps its reservation so the customer can try again. */
    @Transactional
    public void markPaymentFailed(PayableOrder order, String detail) {
        if (!order.open()) return;
        db.update("update palace.customer_order set status = 'payment_failed', updated_at = now() where id = ?", order.id());
        event(order.id(), "payment_failed", detail, "system");
    }

    /** Records a payment step on the order's history (started, pending, refund needed). */
    public void note(UUID orderId, String type, String detail, String actor) {
        event(orderId, type, detail, actor);
    }

    /** Ends an open order and puts its stock back. Callers hold the transaction. */
    private void close(String number, String status, String eventType, String detail, String actor) {
        var row = db.queryForMap("select id, status from palace.customer_order where number = ? for update", number);
        if (!OPEN.contains((String) row.get("status"))) return;
        UUID id = (UUID) row.get("id");
        for (CustomerOrder.Line line : lines(id)) {
            stock.move(line.sku(), line.quantity(), "release", number, "Released: order " + eventType, actor);
        }
        db.update("update palace.customer_order set status = ?, reserved_until = null, stock_released_at = now(), updated_at = now() where id = ?",
            status, id);
        event(id, eventType, detail, actor);
    }

    private CustomerAddress billingAddress(UUID customerId, UUID addressId) {
        if (addressId == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a billing address.");
        return addresses.owned(customerId, addressId);
    }

    void event(UUID orderId, String type, String detail, String actor) {
        db.update("insert into palace.customer_order_event (order_id, type, detail, actor) values (?, ?, ?, ?)", orderId, type, detail, actor);
    }

    private List<CustomerOrder.Line> lines(UUID orderId) {
        return db.query("""
            select sku, product_slug, product_name, variant_label, image, unit_price, quantity, line_total
            from palace.customer_order_line where order_id = ? order by position
            """, (rs, i) -> new CustomerOrder.Line(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
                rs.getBigDecimal(6).toPlainString(), rs.getInt(7), rs.getBigDecimal(8).toPlainString()), orderId);
    }

    /** The full order for staff, by number. */
    public CustomerOrder forStaff(String number) {
        UUID id = orderId(number);
        expireIfDue(id);
        return load(id);
    }

    /** Hands a paid order to packing. Once only; the order must be paid. */
    @Transactional
    public void releaseForPacking(String number, String note, String actor) {
        UUID id = orderId(number);
        PayableOrder order = lock(id);
        if (!"paid".equals(order.status())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Only paid orders can be released for packing.");
        String text = note == null ? "" : note.strip();
        if (text.length() > 250) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Keep the note under 250 characters.");
        int changed = db.update("update palace.customer_order set released_at = now(), released_by = ?, release_note = ?, fulfilment_status = 'packing', updated_at = now(), customer_update_at = now() where id = ? and released_at is null",
            actor, text.isEmpty() ? null : text, id);
        if (changed == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "This order is already released for packing.");
        event(id, "released_for_packing", "Your order is being packed.", actor);
    }

    /** The order id for a number, for staff; 404 if unknown. */
    public UUID idFor(String number) {
        return orderId(number);
    }

    private UUID orderId(String number) {
        return db.queryForList("select id from palace.customer_order where upper(number) = upper(?)", UUID.class, number).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found."));
    }

    private CustomerOrder load(UUID orderId) {
        List<CustomerOrder.Event> events = db.query("""
            select type, detail, created_at from palace.customer_order_event where order_id = ? order by id
            """, (rs, i) -> new CustomerOrder.Event(rs.getString(1), rs.getString(2), rs.getTimestamp(3).toInstant()), orderId);
        return db.queryForObject("""
            select number, status, placed_at, reserved_until, item_total, delivery_fee, tax_total, prices_include_tax, amount_payable,
                shipping_address::text, billing_address::text, released_at, fulfilment_status, delivered_at,
                coalesce(customer_update_at > coalesce(customer_seen_at, '-infinity'), false), cancelled_at, now() from palace.customer_order where id = ?
            """, (rs, i) -> new CustomerOrder(rs.getString(1), rs.getString(2), rs.getTimestamp(3).toInstant(), instant(rs.getTimestamp(4)),
                rs.getBigDecimal(5).toPlainString(), rs.getBigDecimal(6).toPlainString(), rs.getBigDecimal(7).toPlainString(),
                rs.getBoolean(8), rs.getBigDecimal(9).toPlainString(), json.readValue(rs.getString(10), CustomerAddress.class),
                json.readValue(rs.getString(11), CustomerAddress.class), lines(orderId), events, instant(rs.getTimestamp(12)), rs.getString(13),
                shipment(orderId), invoiceNumber(orderId), instant(rs.getTimestamp(14)), rs.getBoolean(15),
                "paid".equals(rs.getString(2)) && (rs.getString(13) == null || CancellationService.BEFORE_DISPATCH.contains(rs.getString(13))),
                returnUntil(rs.getString(2), rs.getString(13), instant(rs.getTimestamp(14)), rs.getTimestamp(17).toInstant()),
                "delivered".equals(rs.getString(13)) ? returns.getObject().returnable(orderId) : java.util.Map.of(),
                refunds.forOrder(orderId), returns.getObject().forOrder(orderId), instant(rs.getTimestamp(16))), orderId);
    }

    private CustomerOrder.Shipment shipment(UUID orderId) {
        return db.query("select reference, carrier, tracking_number, tracking_url, expected_by, dispatched_at from palace.shipment where order_id = ?",
            (rs, i) -> new CustomerOrder.Shipment(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                rs.getObject(5, java.time.LocalDate.class), rs.getTimestamp(6).toInstant()), orderId).stream().findFirst().orElse(null);
    }

    /** End of the return window while it's open; null otherwise. now is the database's clock. */
    private static Instant returnUntil(String status, String fulfilment, Instant deliveredAt, Instant now) {
        if (!"paid".equals(status) || !"delivered".equals(fulfilment) || deliveredAt == null) return null;
        Instant until = deliveredAt.plus(ReturnService.WINDOW);
        return until.isAfter(now) ? until : null;
    }

    private String invoiceNumber(UUID orderId) {
        return db.queryForList("select number from palace.invoice where order_id = ?", String.class, orderId).stream().findFirst().orElse(null);
    }

    /** The order id for this customer's order number, or 404. */
    public UUID ownedOrderId(UUID customerId, String number) {
        return db.queryForList("select id from palace.customer_order where upper(number) = upper(?) and customer_id = ?", UUID.class, number, customerId)
            .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found."));
    }

    private static Instant instant(java.sql.Timestamp value) {
        return value == null ? null : value.toInstant();
    }

    private static List<String> strings(Array array) throws SQLException {
        return array == null ? List.of() : Arrays.asList((String[]) array.getArray());
    }
}
