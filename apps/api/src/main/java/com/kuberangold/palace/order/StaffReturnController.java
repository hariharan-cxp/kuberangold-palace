package com.kuberangold.palace.order;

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

/** Staff → Returns. orders.view sees the queue; returns.manage approves, rejects, records pickup and inspects. */
@RestController
@RequestMapping("/staff-api/returns")
class StaffReturnController {
    private final ReturnService returns;
    private final StaffSessionService staff;

    StaffReturnController(ReturnService returns, StaffSessionService staff) {
        this.returns = returns;
        this.staff = staff;
    }

    record RejectRequest(String reason) {}

    @GetMapping
    List<ReturnService.OrderReturn> list(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(required = false) String state, @RequestParam(required = false) String query) {
        staff.requirePermission(authorization, StaffPermission.ORDERS_VIEW);
        return returns.queue(state, query);
    }

    @GetMapping("/summary")
    Map<String, Long> summary(@RequestHeader(value = "Authorization", required = false) String authorization) {
        staff.requirePermission(authorization, StaffPermission.ORDERS_VIEW);
        return returns.counts();
    }

    @GetMapping("/{reference}")
    ReturnService.OrderReturn get(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        staff.requirePermission(authorization, StaffPermission.ORDERS_VIEW);
        return returns.get(reference);
    }

    @PostMapping("/{reference}/approve")
    ReturnService.OrderReturn approve(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        return returns.approve(reference, staff.requirePermission(authorization, StaffPermission.RETURNS_MANAGE));
    }

    @PostMapping("/{reference}/reject")
    ReturnService.OrderReturn reject(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference,
            @RequestBody RejectRequest request) {
        return returns.reject(reference, request == null ? null : request.reason(), staff.requirePermission(authorization, StaffPermission.RETURNS_MANAGE));
    }

    @PostMapping("/{reference}/picked-up")
    ReturnService.OrderReturn pickedUp(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        return returns.pickedUp(reference, staff.requirePermission(authorization, StaffPermission.RETURNS_MANAGE));
    }

    @PostMapping("/{reference}/inspect")
    ReturnService.OrderReturn inspect(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference,
            @RequestBody ReturnService.InspectRequest request) {
        return returns.inspect(reference, request, staff.requirePermission(authorization, StaffPermission.RETURNS_MANAGE));
    }
}
