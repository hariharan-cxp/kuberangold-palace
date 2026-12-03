package com.kuberangold.palace.payment;

import com.kuberangold.palace.order.OrderService;
import com.kuberangold.palace.settings.PalaceSettingsService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Starts payment attempts for UPI, card and net banking and applies the gateway's answer.
 * <ul>
 * <li>Starting is idempotent per order and key, so a double click never makes two attempts.</li>
 * <li>Starting a new attempt cancels the order's earlier unfinished ones.</li>
 * <li>A gateway callback is applied once: a repeated event id is ignored, and so is any callback for a finished attempt.</li>
 * <li>A UPI collect request is pending until the bank answers; meanwhile the order's items stay reserved, for at most 24 hours.</li>
 * <li>Money for an order that is already paid or expired is recorded and flagged for a refund, never applied twice.</li>
 * </ul>
 * Card numbers and CVVs are checked and dropped: only the brand and last four digits are kept.
 */
@Service
public class PaymentService {
    static final String PROVIDER = "test_gateway";
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final String SELECT = """
        select p.reference, o.number, p.method, p.status, p.amount, p.instrument, p.failure_reason, p.created_at, p.settled_at, p.hold_until
        from palace.payment p join palace.customer_order o on o.id = p.order_id
        """;

    private final JdbcTemplate db;
    private final OrderService orders;
    private final TestGatewaySettings gateway;
    private final PalaceSettingsService settings;

    PaymentService(JdbcTemplate db, OrderService orders, TestGatewaySettings gateway, PalaceSettingsService settings) {
        this.db = db;
        this.orders = orders;
        this.gateway = gateway;
        this.settings = settings;
    }

    public record ManualRequest(String idempotencyKey, String utr, LocalDate paidOn, String amount, String paidFrom) {}

    /**
     * The customer has paid Palace's account and submits the transaction reference (UTR). The order moves to
     * Payment under review and its items stay reserved until staff approve or reject, with no expiry.
     */
    @Transactional
    public Payment submitManual(UUID customerId, String orderNumber, ManualRequest request) {
        if (settings.manualPaymentDetails().isEmpty()) throw bad("Manual payment isn't available.");
        if (request == null) throw bad("Enter your payment details.");
        String key = request.idempotencyKey() == null ? "" : request.idempotencyKey().strip();
        if (!key.matches("[A-Za-z0-9-]{8,64}")) throw bad("Reload the page and try again.");
        OrderService.PayableOrder order = orders.lockForPayment(customerId, orderNumber);
        List<String> existing = db.queryForList("select reference from palace.payment where order_id = ? and idempotency_key = ?",
            String.class, order.id(), key);
        if (!existing.isEmpty()) return db.query(SELECT + " where p.reference = ?", PaymentService::map, existing.getFirst()).getFirst();

        String utr = request.utr() == null ? "" : request.utr().replaceAll("[\\s-]", "").toUpperCase(java.util.Locale.ROOT);
        if (!utr.matches("[A-Z0-9]{6,30}")) throw bad("Enter the transaction reference (UTR) from your bank or UPI app: 6 to 30 letters and numbers.");
        LocalDate today = com.kuberangold.palace.common.DatabaseClock.today(db);
        LocalDate placed = db.queryForObject("select (placed_at at time zone 'Asia/Kolkata')::date from palace.customer_order where id = ?", LocalDate.class, order.id());
        if (request.paidOn() == null || request.paidOn().isAfter(today) || request.paidOn().isBefore(placed.minusDays(1))) {
            throw bad("Enter the date you made the payment.");
        }
        BigDecimal amount;
        try {
            amount = new BigDecimal(request.amount() == null ? "" : request.amount().replace(",", "").strip());
        } catch (NumberFormatException exception) {
            throw bad("Enter the amount you paid.");
        }
        if (amount.signum() <= 0 || amount.scale() > 2 || amount.compareTo(new BigDecimal("100000000")) >= 0) throw bad("Enter the amount you paid.");
        String from = request.paidFrom() == null ? "" : request.paidFrom().strip();
        if (from.length() > 60) throw bad("Keep Paid from under 60 characters.");
        if (Boolean.TRUE.equals(db.queryForObject("""
                select exists (select 1 from palace.manual_payment where upper(utr) = ? and decision is distinct from 'rejected')
                """, Boolean.class, utr))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This UTR has already been submitted. Check the number, or contact us if you think this is a mistake.");
        }

        db.update("update palace.payment set status = 'cancelled', hold_until = null, updated_at = now() where order_id = ? and status in ('started', 'pending')", order.id());
        String reference;
        try {
            reference = db.queryForObject("""
                insert into palace.payment (order_id, method, status, amount, provider, idempotency_key, instrument)
                values (?, 'manual', 'pending', ?, 'manual', ?, ?) returning reference
                """, String.class, order.id(), order.amount(), key, "UTR " + utr);
            db.update("insert into palace.manual_payment (payment_id, utr, paid_on, amount_entered, paid_from) values ((select id from palace.payment where reference = ?), ?, ?, ?, ?)",
                reference, utr, request.paidOn(), amount, from.isEmpty() ? null : from);
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This UTR has already been submitted. Check the number, or contact us if you think this is a mistake.");
        }
        event(paymentId(reference), "submitted", "UTR " + utr + " · ₹" + amount.toPlainString(), null);
        orders.markUnderReview(order, "Manual payment · UTR " + utr + " · " + reference);
        return db.query(SELECT + " where p.reference = ?", PaymentService::map, reference).getFirst();
    }

    public record CardDetails(String number, String name, Integer expiryMonth, Integer expiryYear, String cvv) {}
    public record StartRequest(String method, String idempotencyKey, String upiMode, String upiId, String bank, CardDetails card) {}
    /** What the payment page does next: open the gateway page, show a QR, wait for the bank, or show a failure. */
    public record NextStep(String type, String url, String qrPayload) {}
    public record StartResult(Payment payment, NextStep next) {}

    @Transactional
    public StartResult start(UUID customerId, String orderNumber, StartRequest request) {
        if (!gateway.enabled()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Online payment isn't available yet.");
        if (request == null || request.method() == null) throw bad("Choose a payment method.");
        String key = request.idempotencyKey() == null ? "" : request.idempotencyKey().strip();
        if (!key.matches("[A-Za-z0-9-]{8,64}")) throw bad("Reload the page and try again.");
        OrderService.PayableOrder order = orders.lockForPayment(customerId, orderNumber);
        List<String> existing = db.queryForList("select reference from palace.payment where order_id = ? and idempotency_key = ?",
            String.class, order.id(), key);
        if (!existing.isEmpty()) return result(existing.getFirst());

        String method = request.method();
        String instrument;
        String status = "started";
        String failure = null;
        switch (method) {
            case "card" -> {
                CardDetails card = request.card();
                if (card == null) throw bad("Enter your card details.");
                String number = card.number() == null ? "" : card.number().replaceAll("[\\s-]", "");
                if (!number.matches("[0-9]{12,19}") || !luhn(number)) throw bad("Enter a valid card number.");
                if (card.name() == null || card.name().strip().length() < 2 || card.name().length() > 60) throw bad("Enter the name on the card.");
                if (card.expiryMonth() == null || card.expiryYear() == null || card.expiryMonth() < 1 || card.expiryMonth() > 12) throw bad("Enter the card's expiry month and year.");
                YearMonth expiry = YearMonth.of(card.expiryYear() < 100 ? 2000 + card.expiryYear() : card.expiryYear(), card.expiryMonth());
                if (expiry.isBefore(com.kuberangold.palace.common.DatabaseClock.thisMonth(db))) throw bad("This card has expired.");
                if (card.cvv() == null || !card.cvv().matches("[0-9]{3,4}")) throw bad("Enter the CVV.");
                TestCard test = TestCard.of(number).orElseThrow(() ->
                    bad("The test gateway accepts only its test card numbers, such as 4111 1111 1111 1111."));
                instrument = test.brand() + " •••• " + number.substring(number.length() - 4);
                if (!test.approves()) { status = "failed"; failure = "Your card was declined by the bank. No money was taken."; }
            }
            case "netbanking" -> instrument = NetBankingBank.of(request.bank()).orElseThrow(() -> bad("Choose your bank.")).label();
            case "upi" -> {
                if ("id".equals(request.upiMode())) {
                    String vpa = request.upiId() == null ? "" : request.upiId().strip().toLowerCase();
                    if (!vpa.matches("[a-z0-9._-]{2,256}@[a-z]{2,64}")) throw bad("Enter a valid UPI ID, for example name@bank.");
                    instrument = "UPI ID " + maskVpa(vpa);
                    status = "pending";
                } else {
                    instrument = "UPI QR";
                }
            }
            case "wallet" -> throw bad("Pay with the KuberanGold Wallet option.");
            case "manual" -> throw bad("This payment method isn't available yet.");
            default -> throw bad("Choose a payment method.");
        }

        db.update("""
            update palace.payment set status = 'cancelled', hold_until = null, updated_at = now()
            where order_id = ? and status in ('started', 'pending')
            """, order.id());
        String reference;
        try {
            reference = db.queryForObject("""
                insert into palace.payment (order_id, method, status, amount, provider, provider_reference, idempotency_key, instrument,
                    failure_reason, hold_until, settled_at)
                values (?, ?, ?, ?, ?, ?, ?, ?, ?, case when ? = 'pending' then now() + interval '24 hours' end, case when ? = 'failed' then now() end)
                returning reference
                """, String.class, order.id(), method, status, order.amount(), PROVIDER, "TG-" + UUID.randomUUID().toString().substring(0, 13),
                key, instrument, failure, status, status);
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A payment is already starting. Reload the page.");
        }
        UUID paymentId = paymentId(reference);
        event(paymentId, "started", instrument, null);
        // A new attempt after a failure: the order is waiting for payment again.
        if (!"failed".equals(status)) orders.markAwaitingPayment(order);
        if ("failed".equals(status)) {
            event(paymentId, "failed", failure, null);
            orders.markPaymentFailed(order, method(method) + " declined · " + reference);
        } else if ("pending".equals(status)) {
            orders.note(order.id(), "payment_pending", "Waiting for your bank to confirm the UPI request · " + reference, "system");
        }
        return result(reference);
    }

    public Payment get(UUID customerId, String orderNumber, String reference) {
        return db.query(SELECT + " where upper(p.reference) = upper(?) and upper(o.number) = upper(?) and o.customer_id = ?",
            PaymentService::map, reference, orderNumber, customerId).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found."));
    }

    public List<Payment> forOrder(UUID customerId, String orderNumber) {
        return db.query(SELECT + " where upper(o.number) = upper(?) and o.customer_id = ? order by p.created_at desc",
            PaymentService::map, orderNumber, customerId);
    }

    /** The test gateway's page for one attempt; only the customer who started it can open it. */
    public Payment forGatewayPage(UUID customerId, String reference) {
        if (!gateway.enabled()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found.");
        return db.query(SELECT + " where upper(p.reference) = upper(?) and o.customer_id = ?", PaymentService::map, reference, customerId)
            .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found."));
    }

    public enum CallbackResult { APPLIED, DUPLICATE, IGNORED }

    /** Applies a verified gateway callback. Safe to repeat: each provider event id is applied once. */
    @Transactional
    public CallbackResult applyCallback(String eventId, String reference, String outcome, String reason) {
        if (eventId == null || eventId.isBlank() || reference == null || !("success".equals(outcome) || "failure".equals(outcome))) {
            throw bad("Malformed callback.");
        }
        var rows = db.queryForList("select id, order_id, status, method from palace.payment where reference = ? for update", reference);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found.");
        UUID paymentId = (UUID) rows.getFirst().get("id");
        UUID orderId = (UUID) rows.getFirst().get("order_id");
        String status = (String) rows.getFirst().get("status");
        String method = (String) rows.getFirst().get("method");
        try {
            db.update("insert into palace.payment_event (payment_id, type, detail, provider_event_id) values (?, ?, ?, ?)",
                paymentId, "callback_" + outcome, reason == null ? "" : reason, eventId);
        } catch (DuplicateKeyException exception) {
            return CallbackResult.DUPLICATE;
        }
        if ("succeeded".equals(status) || "failed".equals(status)) return CallbackResult.IGNORED;
        OrderService.PayableOrder order = orders.lock(orderId);

        if ("failure".equals(outcome)) {
            String why = reason == null || reason.isBlank() ? "Payment failed. No money was taken." : reason;
            db.update("update palace.payment set status = 'failed', failure_reason = ?, hold_until = null, settled_at = now(), updated_at = now() where id = ?",
                why, paymentId);
            // A failure on an attempt the customer already replaced doesn't change the order.
            if (!"cancelled".equals(status)) orders.markPaymentFailed(order, method(method) + " failed · " + reference);
            return CallbackResult.APPLIED;
        }
        boolean alreadyPaid = db.queryForObject("select exists (select 1 from palace.payment where order_id = ? and status = 'succeeded' and not needs_refund)",
            Boolean.class, orderId);
        if (order.open() && !alreadyPaid) {
            db.update("update palace.payment set status = 'succeeded', hold_until = null, settled_at = now(), updated_at = now() where id = ?", paymentId);
            orders.markPaid(order, reference, method(method));
        } else {
            db.update("""
                update palace.payment set status = 'succeeded', needs_refund = true, hold_until = null, settled_at = now(), updated_at = now() where id = ?
                """, paymentId);
            event(paymentId, "refund_needed", alreadyPaid ? "The order was already paid by another payment." : "The order had expired before this payment arrived.", null);
            orders.note(orderId, "refund_needed", method(method) + " payment " + reference + " arrived after the order was "
                + (alreadyPaid ? "paid" : "closed") + ". Palace will refund it.", "system");
        }
        return CallbackResult.APPLIED;
    }

    /** The current state of one of the customer's attempts, as start() returns it. */
    public StartResult resultFor(UUID customerId, String reference) {
        Payment payment = db.query(SELECT + " where p.reference = ? and o.customer_id = ?", PaymentService::map, reference, customerId).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found."));
        return result(payment.reference());
    }

    private StartResult result(String reference) {
        Payment payment = db.query(SELECT + " where p.reference = ?", PaymentService::map, reference).getFirst();
        if ("wallet".equals(payment.method())) {
            return new StartResult(payment, new NextStep(switch (payment.status()) {
                case "succeeded" -> "done";
                case "failed" -> "failed";
                default -> "pending";
            }, null, null));
        }
        String page = "/checkout/test-gateway/" + payment.reference();
        NextStep next = switch (payment.status()) {
            case "failed" -> new NextStep("failed", null, null);
            case "succeeded" -> new NextStep("done", null, null);
            case "pending" -> new NextStep("pending", page, null);
            default -> "upi".equals(payment.method())
                ? new NextStep("qr", page, "upi://pay?pa=palace.test@testbank&pn=Kuberangold%20Palace&am=" + payment.amount() + "&cu=INR&tr=" + payment.reference())
                : new NextStep("redirect", page, null);
        };
        return new StartResult(payment, next);
    }

    private UUID paymentId(String reference) {
        return db.queryForObject("select id from palace.payment where reference = ?", UUID.class, reference);
    }

    private void event(UUID paymentId, String type, String detail, String providerEventId) {
        db.update("insert into palace.payment_event (payment_id, type, detail, provider_event_id) values (?, ?, ?, ?)",
            paymentId, type, detail == null ? "" : detail, providerEventId);
    }

    static String method(String method) {
        return switch (method) {
            case "upi" -> "UPI";
            case "card" -> "Card";
            case "netbanking" -> "Net Banking";
            case "wallet" -> "KuberanGold Wallet";
            default -> "Manual payment";
        };
    }

    private static String maskVpa(String vpa) {
        int at = vpa.indexOf('@');
        String name = vpa.substring(0, at);
        return name.charAt(0) + "•••" + (name.length() > 2 ? name.charAt(name.length() - 1) : "") + vpa.substring(at);
    }

    static boolean luhn(String digits) {
        int sum = 0;
        boolean twice = false;
        for (int i = digits.length() - 1; i >= 0; i--) {
            int d = digits.charAt(i) - '0';
            if (twice) { d *= 2; if (d > 9) d -= 9; }
            sum += d;
            twice = !twice;
        }
        return sum % 10 == 0;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static Payment map(ResultSet rs, int row) throws SQLException {
        return new Payment(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getBigDecimal(5).toPlainString(),
            rs.getString(6), rs.getString(7), rs.getTimestamp(8).toInstant(), instant(rs.getTimestamp(9)), instant(rs.getTimestamp(10)));
    }

    private static Instant instant(java.sql.Timestamp value) {
        return value == null ? null : value.toInstant();
    }
}
