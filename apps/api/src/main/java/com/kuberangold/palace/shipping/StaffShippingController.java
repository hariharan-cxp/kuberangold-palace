package com.kuberangold.palace.shipping;

import com.kuberangold.palace.staff.StaffPermission;
import com.kuberangold.palace.staff.StaffSessionService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Staff management of delivery PIN codes. Every change records the staff email and a reason. */
@RestController
@RequestMapping("/shipping/staff/pins")
class StaffShippingController {
    private final StaffSessionService staff;
    private final DeliveryService delivery;

    StaffShippingController(StaffSessionService staff, DeliveryService delivery) {
        this.staff = staff;
        this.delivery = delivery;
    }

    record PinRequest(String pin, String fee, boolean active, String reason, int version, String area) {}
    record BulkRequest(String pins, String fee, String area, boolean active, String reason) {}

    @GetMapping("/check/{pin}")
    PinLookup check(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String pin) {
        staff.requirePermission(authorization, StaffPermission.SHIPPING_MANAGE);
        return delivery.lookup(pin);
    }

    @PostMapping("/bulk")
    BulkResult addMany(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestBody BulkRequest request) {
        String actor = staff.requirePermission(authorization, StaffPermission.SHIPPING_MANAGE);
        return delivery.addMany(request.pins(), request.fee(), request.area(), request.active(), request.reason(), actor);
    }

    @GetMapping
    List<DeliveryPin> list(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "") String query, @RequestParam(defaultValue = "") String status) {
        staff.requirePermission(authorization, StaffPermission.SHIPPING_MANAGE);
        return delivery.list(query, status);
    }

    @PostMapping
    DeliveryPin create(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestBody PinRequest request) {
        String actor = staff.requirePermission(authorization, StaffPermission.SHIPPING_MANAGE);
        return delivery.save(request.pin(), request.fee(), request.active(), request.reason(), 0, actor, request.area());
    }

    @PutMapping("/{pin}")
    DeliveryPin update(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String pin, @RequestBody PinRequest request) {
        String actor = staff.requirePermission(authorization, StaffPermission.SHIPPING_MANAGE);
        if (request.version() < 1) throw new org.springframework.web.server.ResponseStatusException(
            org.springframework.http.HttpStatus.BAD_REQUEST, "Reload the PIN code before saving.");
        return delivery.save(pin, request.fee(), request.active(), request.reason(), request.version(), actor, request.area());
    }

    @GetMapping("/{pin}/events")
    List<DeliveryPinEvent> events(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String pin) {
        staff.requirePermission(authorization, StaffPermission.SHIPPING_MANAGE);
        return delivery.events(pin);
    }
}
