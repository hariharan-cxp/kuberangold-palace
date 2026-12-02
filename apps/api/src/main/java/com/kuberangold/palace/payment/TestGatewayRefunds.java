package com.kuberangold.palace.payment;

import java.math.BigDecimal;
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Refunds on the local test gateway. Like a real gateway it takes the refund reference as an idempotency key,
 * so asking again for the same KP-REF returns the first result. Staff can make refunds fail, to rehearse retries.
 */
@Component
class TestGatewayRefunds {
    private final TestGatewaySettings gateway;
    private final JdbcTemplate db;
    private final AtomicBoolean failing = new AtomicBoolean(false);

    TestGatewayRefunds(TestGatewaySettings gateway, JdbcTemplate db) {
        this.gateway = gateway;
        this.db = db;
    }

    static final class Declined extends RuntimeException {
        Declined(String reason) { super(reason); }
    }

    boolean failing() {
        return failing.get();
    }

    void failing(boolean value) {
        failing.set(value);
    }

    String refund(String paymentReference, String refundReference, BigDecimal amount) {
        if (!gateway.enabled()) throw new Declined("The payment gateway isn't available for refunds.");
        var existing = db.queryForList("select provider_reference from palace.test_gateway_refund where refund_reference = ?", String.class, refundReference);
        if (!existing.isEmpty()) return existing.getFirst();
        if (failing.get()) throw new Declined("The gateway declined the refund (test failure).");
        String provider = "TGR-" + refundReference.substring(refundReference.lastIndexOf('-') + 1) + "-" + Long.toString(System.nanoTime() % 1_000_000, 36).toUpperCase();
        db.update("insert into palace.test_gateway_refund (refund_reference, payment_reference, amount, provider_reference) values (?, ?, ?, ?) on conflict do nothing",
            refundReference, paymentReference, amount, provider);
        return db.queryForObject("select provider_reference from palace.test_gateway_refund where refund_reference = ?", String.class, refundReference);
    }
}
