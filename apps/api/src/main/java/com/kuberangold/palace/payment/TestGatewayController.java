package com.kuberangold.palace.payment;

import com.kuberangold.palace.customer.CustomerSessionService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

/**
 * The local test gateway. callback is the webhook a real gateway will call (signature in X-Palace-Signature).
 * The page endpoints stand in for the gateway's hosted page: the customer who started the payment can
 * approve or decline it, which sends a signed callback through the same path.
 */
@RestController
@RequestMapping("/payments-api/test-gateway")
class TestGatewayController {
    private final TestGatewaySettings gateway;
    private final PaymentService payments;
    private final CustomerSessionService sessions;
    private final ObjectMapper json;

    TestGatewayController(TestGatewaySettings gateway, PaymentService payments, CustomerSessionService sessions, ObjectMapper json) {
        this.gateway = gateway;
        this.payments = payments;
        this.sessions = sessions;
        this.json = json;
    }

    record Callback(String eventId, String paymentReference, String outcome, String reason) {}
    record SimulateRequest(String outcome) {}

    @PostMapping("/callback")
    Map<String, String> callback(@RequestHeader(value = "X-Palace-Signature", required = false) String signature, @RequestBody String body) {
        if (!gateway.enabled()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (!gateway.verify(body, signature)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Bad signature.");
        Callback callback = json.readValue(body, Callback.class);
        return Map.of("result", payments.applyCallback(callback.eventId(), callback.paymentReference(), callback.outcome(), callback.reason()).name());
    }

    @GetMapping("/payments/{reference}")
    Payment page(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        return payments.forGatewayPage(sessions.signedInCustomerId(authorization), reference);
    }

    /** Approve or decline on the test gateway's page. Repeating the same choice is a duplicate callback and is ignored. */
    @PostMapping("/payments/{reference}/simulate")
    Map<String, String> simulate(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String reference, @RequestBody SimulateRequest request) {
        Payment payment = payments.forGatewayPage(sessions.signedInCustomerId(authorization), reference);
        String outcome = "success".equals(request.outcome()) ? "success" : "failure";
        String body = json.writeValueAsString(new Callback("sim-" + payment.reference() + "-" + outcome, payment.reference(), outcome,
            "success".equals(outcome) ? null : switch (payment.method()) {
                case "upi" -> "The UPI request was declined. No money was taken.";
                case "netbanking" -> "The bank cancelled the payment. No money was taken.";
                default -> "Payment failed at the bank. No money was taken.";
            }));
        // Same path as a real webhook: sign, verify, apply.
        return callback(gateway.sign(body), body);
    }

}
