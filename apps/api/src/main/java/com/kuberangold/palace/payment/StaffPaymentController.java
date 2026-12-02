package com.kuberangold.palace.payment;

import com.kuberangold.palace.staff.StaffPermission;
import com.kuberangold.palace.staff.StaffSessionService;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Staff → Payments: verify Manual payments. Needs payments.approve. */
@RestController
@RequestMapping("/staff-api/payments")
class StaffPaymentController {
    private final ManualPaymentReviewService reviews;
    private final StaffSessionService staff;

    StaffPaymentController(ManualPaymentReviewService reviews, StaffSessionService staff) {
        this.reviews = reviews;
        this.staff = staff;
    }

    record ApproveRequest(String amountReceived, String note) {}
    record RejectRequest(String reason) {}

    @GetMapping
    List<ManualPaymentReview> list(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "awaiting") String state, @RequestParam(defaultValue = "") String query) {
        staff.requirePermission(authorization, StaffPermission.PAYMENTS_APPROVE);
        return reviews.list(state, query);
    }

    @GetMapping("/summary")
    Map<String, Long> summary(@RequestHeader(value = "Authorization", required = false) String authorization) {
        staff.requirePermission(authorization, StaffPermission.PAYMENTS_APPROVE);
        return Map.of("awaiting", reviews.awaitingCount());
    }

    @GetMapping("/{reference}")
    ManualPaymentReview get(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        staff.requirePermission(authorization, StaffPermission.PAYMENTS_APPROVE);
        return reviews.get(reference);
    }

    @PostMapping("/{reference}/approve")
    ManualPaymentReview approve(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference,
            @RequestBody ApproveRequest request) {
        return reviews.approve(reference, request.amountReceived(), request.note(), staff.requirePermission(authorization, StaffPermission.PAYMENTS_APPROVE));
    }

    @PostMapping("/{reference}/reject")
    ManualPaymentReview reject(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference,
            @RequestBody RejectRequest request) {
        return reviews.reject(reference, request.reason(), staff.requirePermission(authorization, StaffPermission.PAYMENTS_APPROVE));
    }
}
