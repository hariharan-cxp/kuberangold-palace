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
    /** Mirrors the Stock page's levels: out = 0 units, low = 1 to 2 units. */
    static final int LOW_STOCK_MAX = 2;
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
    public record Orders(long ready, long pack, long dispatch, long problems, List<RecentOrder> recent) {}
    /** No mobile number or address: the Overview shows only the customer's display name. */
    public record RecentOrder(String number, String status, String fulfilmentStatus, Instant placedAt, String customerName, String amountPayable) {}
    /** Orders placed, order payments confirmed (and their amount) and orders delivered since midnight in India. */
    public record Today(long ordersPlaced, long paymentsConfirmed, String amountConfirmed, long ordersDelivered) {}
    /** Return requests awaiting a decision, and returns picked up and waiting for inspection. */
    public record Returns(long requested, long pickedUp) {}
    public record Refunds(long failed, long needed) {}
    /** Published SKUs only (the Stock page's Published filter). */
    public record Stock(long out, long low, List<LowSku> lowSkus) {}
    public record LowSku(String sku, String productName, String size, String purity, String weight, int stock) {}
    /** No supplier invoice number or cost. */
    public record Receipt(String reference, String vendorName, LocalDate receivedOn, Instant createdAt, int units) {}
    public record Overview(Orders orders, Today today, Long paymentsToVerify, Returns returns, Refunds refunds, Stock stock,
            List<Receipt> receipts, Long draftProducts, List<String> unavailable) {}

    public Overview overview(StaffMember member) {
        List<String> unavailable = new ArrayList<>();
        boolean ordersView = member.can(StaffPermission.ORDERS_VIEW);
        boolean stockView = member.can(StaffPermission.STOCK_ADJUST) || member.can(StaffPermission.STOCK_RECEIVE) || member.can(StaffPermission.CATALOG_MANAGE);
        boolean receiptsView = member.can(StaffPermission.STOCK_RECEIVE) || member.can(StaffPermission.VENDORS_MANAGE);
        return new Overview(
            ordersView ? section("orders", unavailable, this::orders) : null,
            ordersView ? section("today", unavailable, this::today) : null,
            member.can(StaffPermission.PAYMENTS_APPROVE) ? section("payments", unavailable, payments::awaitingCount) : null,
            ordersView ? section("returns", unavailable, () -> {
                Map<String, Long> counts = returns.counts();
                return new Returns(counts.get("requested"), counts.get("picked_up"));
            }) : null,
            ordersView ? section("refunds", unavailable, () -> {
                Map<String, Long> counts = refunds.counts();
                return new Refunds(counts.get("failed"), counts.get("needed"));
            }) : null,
            stockView ? section("stock", unavailable, this::stock) : null,
            receiptsView ? section("receipts", unavailable, () -> stock.receipts("", 5).stream()
                .map(r -> new Receipt(r.reference(), r.vendorName(), r.receivedOn(), r.createdAt(), r.totalQuantity())).toList()) : null,
            member.can(StaffPermission.CATALOG_MANAGE) ? section("catalog", unavailable,
                () -> db.queryForObject("select count(*) from palace.product where status = 'draft'", Long.class)) : null,
            List.copyOf(unavailable));
    }

    private Orders orders() {
        Map<String, Long> counts = orders.counts();
        List<RecentOrder> recent = orders.recent(5).stream()
            .map(o -> new RecentOrder(o.number(), o.status(), o.fulfilmentStatus(), o.placedAt(), o.customerName(), o.amountPayable())).toList();
        return new Orders(counts.get("ready"), counts.get("pack"), counts.get("dispatch"), counts.get("problems"), recent);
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
            select count(*) filter (where v.stock = 0), count(*) filter (where v.stock between 1 and ?)
            from palace.variant v join palace.product p on p.slug = v.product_slug where p.status = 'published'
            """, (rs, i) -> new long[] {rs.getLong(1), rs.getLong(2)}, LOW_STOCK_MAX);
        List<LowSku> low = db.query("""
            select v.sku, p.details->>'name', v.details->>'size', v.details->>'purity', v.details->>'weight', v.stock
            from palace.variant v join palace.product p on p.slug = v.product_slug
            where p.status = 'published' and v.stock between 1 and ?
            order by v.stock, p.details->>'name', v.sku limit 5
            """, (rs, i) -> new LowSku(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5), rs.getInt(6)), LOW_STOCK_MAX);
        return new Stock(counts[0], counts[1], low);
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
