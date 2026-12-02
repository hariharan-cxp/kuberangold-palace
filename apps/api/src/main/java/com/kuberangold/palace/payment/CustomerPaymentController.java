package com.kuberangold.palace.payment;

import com.kuberangold.palace.customer.CustomerSessionService;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Payment attempts for the signed-in customer's own orders. */
@RestController
@RequestMapping("/customer-api")
class CustomerPaymentController {
    private final CustomerSessionService sessions;
    private final PaymentService payments;
    private final TestGatewaySettings gateway;
    private final com.kuberangold.palace.settings.PalaceSettingsService settings;
    private final WalletPaymentService wallet;

    CustomerPaymentController(CustomerSessionService sessions, PaymentService payments, TestGatewaySettings gateway,
            com.kuberangold.palace.settings.PalaceSettingsService settings, WalletPaymentService wallet) {
        this.sessions = sessions;
        this.payments = payments;
        this.gateway = gateway;
        this.settings = settings;
        this.wallet = wallet;
    }

    @GetMapping("/payment-options")
    java.util.Map<String, Object> options(@RequestHeader(value = "Authorization", required = false) String authorization) {  // payment methods offered on the payment page
        var options = new java.util.LinkedHashMap<String, Object>();
        options.put("banks", NetBankingBank.views());
        options.put("online", gateway.enabled());
        options.put("testMode", gateway.enabled());
        options.put("manual", settings.manualPaymentDetails().orElse(null));
        // Live from KuberanGold for a linked customer: available balance and whether the wallet can pay.
        options.put("wallet", sessions.customerIdIfSignedIn(authorization).map(wallet::option).orElse(null));
        return options;
    }

    @PostMapping("/orders/{number}/payments")
    ResponseEntity<PaymentService.StartResult> start(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String number, @RequestBody PaymentService.StartRequest request) {
        UUID customerId = sessions.signedInCustomerId(authorization);
        PaymentService.StartResult result = request != null && "wallet".equals(request.method())
            ? wallet.pay(customerId, number, request.idempotencyKey())
            : payments.start(customerId, number, request);
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(result);
    }

    @PostMapping("/orders/{number}/manual-payment")
    ResponseEntity<Payment> manual(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String number, @RequestBody PaymentService.ManualRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore())
            .body(payments.submitManual(sessions.signedInCustomerId(authorization), number, request));
    }

    @GetMapping("/orders/{number}/payments")
    List<Payment> list(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String number) {
        return payments.forOrder(sessions.signedInCustomerId(authorization), number);
    }

    @GetMapping("/orders/{number}/payments/{reference}")
    ResponseEntity<Payment> get(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String number, @PathVariable String reference) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(payments.get(sessions.signedInCustomerId(authorization), number, reference));
    }
}
