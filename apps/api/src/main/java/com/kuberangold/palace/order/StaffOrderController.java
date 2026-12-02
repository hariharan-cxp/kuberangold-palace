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

/** Staff → Orders. Viewing needs orders.view; Release for packing needs orders.release. */
@RestController
@RequestMapping("/staff-api/orders")
class StaffOrderController {
    private final StaffOrderService staffOrders;
    private final OrderService orders;
    private final StaffSessionService staff;
    private final FulfilmentService fulfilment;
    private final com.kuberangold.palace.invoice.InvoiceService invoices;
    private final CancellationService cancellations;

    StaffOrderController(StaffOrderService staffOrders, OrderService orders, StaffSessionService staff, FulfilmentService fulfilment,
            com.kuberangold.palace.invoice.InvoiceService invoices, CancellationService cancellations) {
        this.staffOrders = staffOrders;
        this.orders = orders;
        this.staff = staff;
        this.fulfilment = fulfilment;
        this.invoices = invoices;
        this.cancellations = cancellations;
    }

    record ReleaseRequest(String note) {}

    @GetMapping
    List<StaffOrderRow> list(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "") String stage, @RequestParam(defaultValue = "") String query) {
        staff.requirePermission(authorization, StaffPermission.ORDERS_VIEW);
        return staffOrders.list(stage, query);
    }

    @GetMapping("/summary")
    Map<String, Long> summary(@RequestHeader(value = "Authorization", required = false) String authorization) {
        staff.requirePermission(authorization, StaffPermission.ORDERS_VIEW);
        return staffOrders.counts();
    }

    @GetMapping("/{number}")
    StaffOrderService.Detail detail(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String number) {
        staff.requirePermission(authorization, StaffPermission.ORDERS_VIEW);
        return staffOrders.detail(number);
    }

    record CancelRequest(String reason) {}

    @PostMapping("/{number}/cancel")
    StaffOrderService.Detail cancel(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String number,
            @RequestBody CancelRequest request) {
        cancellations.cancel(number, null, request == null ? null : request.reason(), staff.requirePermission(authorization, StaffPermission.ORDERS_CANCEL));
        return staffOrders.detail(number);
    }

    @PostMapping("/{number}/pack")
    StaffOrderService.Detail pack(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String number,
            @RequestBody FulfilmentService.PackRequest request) {
        fulfilment.pack(number, request, staff.requirePermission(authorization, StaffPermission.ORDERS_FULFIL));
        return staffOrders.detail(number);
    }

    @PostMapping("/{number}/dispatch")
    StaffOrderService.Detail dispatch(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String number,
            @RequestBody FulfilmentService.DispatchRequest request) {
        fulfilment.dispatch(number, request, staff.requirePermission(authorization, StaffPermission.ORDERS_FULFIL));
        return staffOrders.detail(number);
    }

    @PostMapping("/{number}/delivery")
    StaffOrderService.Detail delivery(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String number,
            @RequestBody FulfilmentService.DeliveryUpdate request) {
        fulfilment.update(number, request, staff.requirePermission(authorization, StaffPermission.ORDERS_FULFIL));
        return staffOrders.detail(number);
    }

    @GetMapping("/{number}/invoice")
    com.kuberangold.palace.invoice.InvoiceService.InvoiceView invoice(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String number) {
        staff.requirePermission(authorization, StaffPermission.ORDERS_VIEW);
        return invoices.forOrder(orders.idFor(number)).orElseThrow(() ->
            new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "No invoice yet."));
    }

    @PostMapping("/{number}/release")
    StaffOrderService.Detail release(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String number,
            @RequestBody(required = false) ReleaseRequest request) {
        String actor = staff.requirePermission(authorization, StaffPermission.ORDERS_RELEASE);
        orders.releaseForPacking(number, request == null ? null : request.note(), actor);
        return staffOrders.detail(number);
    }
}
