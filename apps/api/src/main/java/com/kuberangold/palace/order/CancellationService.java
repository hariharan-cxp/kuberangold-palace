package com.kuberangold.palace.order;

import com.kuberangold.palace.payment.RefundService;
import com.kuberangold.palace.stock.StockService;
import java.math.BigDecimal;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Cancelling a paid order before dispatch (D11), by the customer or by staff: the order is cancelled, every unit
 * goes back to stock once, and the whole amount paid, delivery fee included, is refunded to the original method.
 */
@Service
public class CancellationService {
    static final Set<String> BEFORE_DISPATCH = Set.of("packing", "packed");
    private final JdbcTemplate db;
    private final OrderService orders;
    private final StockService stock;
    private final RefundService refunds;

    CancellationService(JdbcTemplate db, OrderService orders, StockService stock, RefundService refunds) {
        this.db = db;
        this.orders = orders;
        this.stock = stock;
        this.refunds = refunds;
    }

    /** customerId is null when staff cancel; the actor is then the staff email. */
    @Transactional
    public void cancel(String number, UUID customerId, String reason, String actor) {
        UUID id = customerId == null ? orders.idFor(number) : orders.ownedOrderId(customerId, number);
        var order = db.queryForMap("select number, status, fulfilment_status, stock_released_at from palace.customer_order where id = ? for update", id);
        String fulfilment = (String) order.get("fulfilment_status");
        if (!"paid".equals(order.get("status"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "cancelled".equals(order.get("status")) ? "This order is already cancelled." : "Only paid orders can be cancelled here.");
        }
        if (fulfilment != null && !BEFORE_DISPATCH.contains(fulfilment)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This order has been dispatched, so it can't be cancelled. You can return it after delivery.");
        }
        String text = reason == null ? "" : reason.strip();
        if (text.length() > 250) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Keep the reason under 250 characters.");
        if (customerId == null && text.length() < 3) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Give the reason for cancelling.");
        db.update("""
            update palace.customer_order set status = 'cancelled', cancelled_at = now(), cancelled_by = ?, cancel_reason = ?, stock_released_at = now(),
                updated_at = now(), customer_update_at = case when ? then now() else customer_update_at end where id = ?
            """, actor, text.isEmpty() ? null : text, customerId == null, id);
        for (var line : db.queryForList("select sku, quantity from palace.customer_order_line where order_id = ? order by position", id)) {
            stock.move((String) line.get("sku"), (Integer) line.get("quantity"), "cancel_restock", (String) order.get("number"), "Order cancelled before dispatch", actor);
        }
        UUID payment = refunds.paidPayment(id);
        BigDecimal paid = db.queryForObject("select amount from palace.payment where id = ?", BigDecimal.class, payment);
        String refund = refunds.create(payment, paid, "cancellation", null, customerId == null ? "Cancelled by Palace: " + text : "Cancelled by the customer", actor);
        orders.event(id, "cancelled", (customerId == null ? "Cancelled by Palace: " + text : "You cancelled this order" + (text.isEmpty() ? "" : ": " + text))
            + ". Refund " + refund + " of ₹" + paid.toPlainString() + " started.", actor);
    }
}
