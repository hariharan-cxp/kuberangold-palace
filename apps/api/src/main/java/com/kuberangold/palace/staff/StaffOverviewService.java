package com.kuberangold.palace.staff;

import com.kuberangold.palace.order.ReturnService;
import com.kuberangold.palace.order.StaffOrderService;
import com.kuberangold.palace.payment.ManualPaymentReviewService;
import com.kuberangold.palace.payment.RefundService;
import com.kuberangold.palace.stock.StockService;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * The staff Overview: today's operational picture for one staff member. Each section is computed only when the member's role
 * can open the page it links to, so a hidden module sends neither a count nor records. Every count reuses the definition of the
 * list it links to. A section that fails is named in {@code unavailable} and left null, so the rest of the page still works.
 * "Today" is the calendar day in India (Asia/Kolkata).
 */
@Service
public class StaffOverviewService {
    private static final Logger log = LoggerFactory.getLogger(StaffOverviewService.class);
    /** Mirrors the Stock page's levels: out = 0 units, low = 1 unit up to the product's own low-stock level (2 unless staff change it). */
    private static final String TODAY_START = "(date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')";

    private final JdbcTemplate db;
    private final StaffOrderService orders;
    private final ReturnService returns;
    private final RefundService refunds;
    private final ManualPaymentReviewService payments;
    private final StockService stock;

    StaffOverviewService(JdbcTemplate db, StaffOrderService orders, ReturnService returns, RefundService refunds,
            ManualPaymentReviewService payments, StockService stock) {
        this.db = db;
        this.orders = orders;
        this.returns = returns;
        this.refunds = refunds;
        this.payments = payments;
        this.stock = stock;
    }

    /** Orders by stage (same filters as the Orders tabs) and the latest five orders. */
    /** oldest: when the longest-waiting order in each stage started waiting (ready, pack, dispatch, problems); absent when empty. */
    public record Orders(long ready, long pack, long dispatch, long problems, Map<String, Instant> oldest, List<RecentOrder> recent) {}
    /** No mobile number or address: the Overview shows only the customer's display name. */
    public record RecentOrder(String number, String status, String fulfilmentStatus, Instant placedAt, String customerName, String amountPayable) {}
    /** Orders placed, order payments confirmed (and their amount) and orders delivered since midnight in India. */
    public record Today(long ordersPlaced, long paymentsConfirmed, String amountConfirmed, long ordersDelivered) {}
    /** Return requests awaiting a decision, and returns picked up and waiting for inspection. */
    public record Returns(long requested, long pickedUp, Instant requestedOldest, Instant pickedUpOldest) {}
    public record Refunds(long failed, long needed, Instant failedOldest, Instant neededOldest) {}
    /** Manual payments awaiting verification, and when the oldest was submitted. */
    public record Payments(long awaiting, Instant oldest) {}
    /**
     * One line of recent activity. kind "order": an order history event (type is the event, reference the order number).
     * kind "stock": a stock movement (type is its kind, reference the SKU, with product name, change and reason). actor is a
     * staff member's name, "Customer" or "Palace".
     */
    public record Activity(String kind, String type, String reference, String name, Integer change, String reason, String actor, Instant at) {}
    /**
     * Published products only (the Stock page's Published filter). out and low count sizes, as the Stock page's summary numbers
     * do; outProducts and lowProducts count the products those sizes belong to, which is what the linked Stock list shows.
     */
    public record Stock(long out, long low, List<LowSku> lowSkus, long outProducts, long lowProducts) {}
    /** KuberanGold link conflicts waiting for someone to resolve them by hand, and since when the oldest has waited. */
    public record Customers(long conflicts, Instant conflictsOldest) {}
    public record LowSku(String sku, String productName, String size, String purity, String weight, int stock, int lowStockAt) {}
    /** No supplier invoice number or cost. */
    public record Receipt(String reference, String vendorName, LocalDate receivedOn, Instant createdAt, int units) {}
    public record Overview(Orders orders, Today today, Payments payments, Returns returns, Refunds refunds, Stock stock,
            List<Receipt> receipts, Long draftProducts, List<Activity> activity, List<String> unavailable, Customers customers) {}

    public Overview overview(StaffMember member) {
        List<String> unavailable = new ArrayList<>();
        boolean ordersView = member.can(StaffPermission.ORDERS_VIEW);
        boolean stockView = member.can(StaffPermission.STOCK_ADJUST) || member.can(StaffPermission.STOCK_RECEIVE) || member.can(StaffPermission.CATALOG_MANAGE);
        boolean receiptsView = member.can(StaffPermission.STOCK_RECEIVE) || member.can(StaffPermission.VENDORS_MANAGE);
        return new Overview(
            ordersView ? section("orders", unavailable, this::orders) : null,
            ordersView ? section("today", unavailable, this::today) : null,
            member.can(StaffPermission.PAYMENTS_APPROVE) ? section("payments", unavailable,
                () -> new Payments(payments.awaitingCount(), payments.oldestAwaiting())) : null,
            ordersView ? section("returns", unavailable, () -> {
                Map<String, Long> counts = returns.counts();
                Map<String, Instant> oldest = returns.oldest();
                return new Returns(counts.get("requested"), counts.get("picked_up"), oldest.get("requested"), oldest.get("picked_up"));
            }) : null,
            ordersView ? section("refunds", unavailable, () -> {
                Map<String, Long> counts = refunds.counts();
                Map<String, Instant> oldest = refunds.oldest();
                return new Refunds(counts.get("failed"), counts.get("needed"), oldest.get("failed"), oldest.get("needed"));
            }) : null,
            stockView ? section("stock", unavailable, this::stock) : null,
            receiptsView ? section("receipts", unavailable, () -> stock.receipts("", 5).stream()
                .map(r -> new Receipt(r.reference(), r.vendorName(), r.receivedOn(), r.createdAt(), r.totalQuantity())).toList()) : null,
            member.can(StaffPermission.CATALOG_MANAGE) ? section("catalog", unavailable,
                () -> db.queryForObject("select count(*) from palace.product where status = 'draft'", Long.class)) : null,
            ordersView ? section("activity", unavailable, this::orderActivity) : stockView ? section("activity", unavailable, this::stockActivity) : null,
            unavailable, member.can(StaffPermission.CUSTOMERS_VIEW) ? section("customers", unavailable, () -> db.queryForObject("""
                select count(*), min(coalesce(checked_at, next_check_at)) from palace.customer_link where status = 'conflict'
                """, (rs, i) -> new Customers(rs.getLong(1), rs.getTimestamp(2) == null ? null : rs.getTimestamp(2).toInstant()))) : null);
    }

    private Orders orders() {
        Map<String, Long> counts = orders.counts();
        List<RecentOrder> recent = orders.recent(5).stream()
            .map(o -> new RecentOrder(o.number(), o.status(), o.fulfilmentStatus(), o.placedAt(), o.customerName(), o.amountPayable())).toList();
        return new Orders(counts.get("ready"), counts.get("pack"), counts.get("dispatch"), counts.get("problems"), orders.oldest(), recent);
    }

    private static final String ACTOR = """
        case when %1$s = 'customer' then 'Customer' when %1$s = 'system' then 'Palace'
            else coalesce((select s.full_name from palace.staff s where s.email = %1$s), %1$s) end""";

    /** Steps staff follow. Automatic expiry and checkout bookkeeping (expired, replaced, payment started) are left out as noise. */
    private static final String ACTIVITY_TYPES = String.join(", ", List.of("placed", "payment_confirmed", "payment_submitted", "payment_failed",
        "payment_rejected", "released_for_packing", "packed", "dispatched", "delivered", "delivery_failed", "returned_to_palace", "cancelled",
        "return_requested", "return_approved", "return_rejected", "return_picked_up", "return_received", "refunded").stream().map(t -> "'" + t + "'").toList());

    /** The latest 5 order history events, newest first. Event details (which can hold staff notes) stay on the order page. */
    private List<Activity> orderActivity() {
        return db.query("""
            select e.type, o.number, %s, e.created_at
            from palace.customer_order_event e join palace.customer_order o on o.id = e.order_id
            where e.type in (%s)
            order by e.created_at desc, e.id desc limit 5
            """.formatted(ACTOR.formatted("e.actor"), ACTIVITY_TYPES),
            (rs, i) -> new Activity("order", rs.getString(1), rs.getString(2), null, null, null, rs.getString(3), rs.getTimestamp(4).toInstant()));
    }

    /** For stock roles without Orders: the latest 5 stock movements, newest first. */
    private List<Activity> stockActivity() {
        return db.query("""
            select m.kind, m.sku, p.details->>'name', m.change, m.reason, %s, m.created_at
            from palace.stock_movement m left join palace.variant v on v.sku = m.sku left join palace.product p on p.slug = v.product_slug
            order by m.created_at desc, m.id desc limit 5
            """.formatted(ACTOR.formatted("m.actor")),
            (rs, i) -> new Activity("stock", rs.getString(1), rs.getString(2), rs.getString(3), rs.getInt(4), rs.getString(5), rs.getString(6),
                rs.getTimestamp(7).toInstant()));
    }

    /**
     * Each number is dated by its own event: an order by when it was placed, a payment by when it was confirmed (settled_at),
     * a delivery by delivered_at. A payment counts on the day it was confirmed whatever its order's status is now. Payments that
     * arrived after their order was already paid or closed (needs_refund) are not order payments and are left out.
     */
    private Today today() {
        return db.queryForObject("""
            select (select count(*) from palace.customer_order where placed_at >= %1$s),
                (select count(*) from palace.payment where status = 'succeeded' and not needs_refund and settled_at >= %1$s),
                (select coalesce(sum(amount), 0) from palace.payment where status = 'succeeded' and not needs_refund and settled_at >= %1$s),
                (select count(*) from palace.customer_order where delivered_at >= %1$s)
            """.formatted(TODAY_START), (rs, i) -> new Today(rs.getLong(1), rs.getLong(2), rs.getBigDecimal(3).toPlainString(), rs.getLong(4)));
    }

    private Stock stock() {
        long[] counts = db.queryForObject("""
            select count(*) filter (where v.stock = 0), count(*) filter (where v.stock between 1 and p.low_stock_at),
                count(distinct p.slug) filter (where v.stock = 0), count(distinct p.slug) filter (where v.stock between 1 and p.low_stock_at)
            from palace.variant v join palace.product p on p.slug = v.product_slug where p.status = 'published'
            """, (rs, i) -> new long[] {rs.getLong(1), rs.getLong(2), rs.getLong(3), rs.getLong(4)});
        List<LowSku> low = db.query("""
            select v.sku, p.details->>'name', v.details->>'size', v.details->>'purity', v.details->>'weight', v.stock, p.low_stock_at
            from palace.variant v join palace.product p on p.slug = v.product_slug
            where p.status = 'published' and v.stock between 1 and p.low_stock_at
            order by v.stock, p.details->>'name', v.sku limit 5
            """, (rs, i) -> new LowSku(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5), rs.getInt(6), rs.getInt(7)));
        return new Stock(counts[0], counts[1], low, counts[2], counts[3]);
    }

    private static <T> T section(String name, List<String> unavailable, Supplier<T> load) {
        try {
            return load.get();
        } catch (RuntimeException failure) {
            log.warn("Overview section {} could not be loaded", name, failure);
            unavailable.add(name);
            return null;
        }
    }
}
