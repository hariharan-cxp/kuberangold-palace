package com.kuberangold.palace.payment;

import com.kuberangold.palace.staff.StaffPermission;
import com.kuberangold.palace.staff.StaffSessionService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Staff → Refunds. Anyone with orders.view can see the queue; refunds.issue is needed to send, retry or record one. */
@RestController
@RequestMapping("/staff-api/refunds")
class StaffRefundController {
    private final RefundService refunds;
    private final StaffSessionService staff;
    private final TestGatewayRefunds gateway;

    StaffRefundController(RefundService refunds, StaffSessionService staff, TestGatewayRefunds gateway) {
        this.refunds = refunds;
        this.staff = staff;
        this.gateway = gateway;
    }

    record Queue(List<Refund> refunds, List<RefundService.LatePayment> latePayments, boolean testGatewayFailing) {}
    record Detail(Refund refund, List<RefundService.RefundEvent> events) {}
    record TestMode(Boolean failing) {}

    @GetMapping
    Queue list(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestParam(required = false) String state,
            @RequestParam(required = false) String query) {
        staff.requirePermission(authorization, StaffPermission.ORDERS_VIEW);
        return new Queue("needed".equals(state) ? List.of() : refunds.list(state, query), refunds.latePayments(), gateway.failing());
    }

    @GetMapping("/summary")
    Map<String, Long> summary(@RequestHeader(value = "Authorization", required = false) String authorization) {
        staff.requirePermission(authorization, StaffPermission.ORDERS_VIEW);
        return refunds.counts();
    }

    @GetMapping("/{reference}")
    Detail get(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        staff.requirePermission(authorization, StaffPermission.ORDERS_VIEW);
        return new Detail(refunds.find(reference), refunds.events(reference));
    }

    @PostMapping("/{reference}/retry")
    Detail retry(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        refunds.retry(reference, staff.requirePermission(authorization, StaffPermission.REFUNDS_ISSUE));
        return get(authorization, reference);
    }

    @PostMapping("/{reference}/bank-transfer")
    Detail bankTransfer(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference,
            @RequestBody RefundService.BankTransfer request) {
        refunds.recordBankTransfer(reference, request, staff.requirePermission(authorization, StaffPermission.REFUNDS_ISSUE));
        return get(authorization, reference);
    }

    @PostMapping("/late-payments/{paymentReference}")
    Detail refundLatePayment(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String paymentReference) {
        String reference = refunds.refundLatePayment(paymentReference, staff.requirePermission(authorization, StaffPermission.REFUNDS_ISSUE));
        return get(authorization, reference);
    }

    /** Local test gateway only: make gateway refunds fail so retries can be rehearsed. */
    @PostMapping("/test-gateway-mode")
    Map<String, Boolean> testMode(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestBody TestMode request) {
        staff.requirePermission(authorization, StaffPermission.REFUNDS_ISSUE);
        if (request == null || request.failing() == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Say whether refunds should fail.");
        gateway.failing(request.failing());
        return Map.of("failing", gateway.failing());
    }
}
