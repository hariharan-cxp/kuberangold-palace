package com.kuberangold.palace.vendor;

import com.kuberangold.palace.staff.StaffMember;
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

/**
 * Staff → Vendors. Managing vendors needs vendors.manage. Staff who record stock receipts (stock.receive)
 * can list vendors to choose one, but see only names and references, not contact details.
 */
@RestController
@RequestMapping("/staff-api/vendors")
class StaffVendorController {
    private final VendorService vendors;
    private final StaffSessionService staff;

    StaffVendorController(VendorService vendors, StaffSessionService staff) {
        this.vendors = vendors;
        this.staff = staff;
    }

    record VendorRequest(Integer version, String name, String gstin, String contactPerson, String phone, String email, String city, String notes) {
        VendorService.VendorDetails details() {
            return new VendorService.VendorDetails(name, gstin, contactPerson, phone, email, city, notes);
        }
    }
    record ActiveRequest(boolean active) {}
    record VendorDetailResponse(Vendor vendor, List<VendorService.VendorEvent> events) {}

    @GetMapping
    List<Vendor> list(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "") String query, @RequestParam(defaultValue = "") String status) {
        StaffMember member = staff.requireAny(authorization, StaffPermission.VENDORS_MANAGE, StaffPermission.STOCK_RECEIVE);
        List<Vendor> list = vendors.list(query, status);
        if (member.can(StaffPermission.VENDORS_MANAGE)) return list;
        return list.stream().filter(Vendor::active).map(v -> new Vendor(v.id(), v.reference(), v.name(), null, null, null, null,
            v.city(), "", true, v.version(), v.receiptCount(), null, v.updatedAt())).toList();
    }

    @GetMapping("/{reference}")
    VendorDetailResponse get(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        staff.requirePermission(authorization, StaffPermission.VENDORS_MANAGE);
        return new VendorDetailResponse(vendors.get(reference), vendors.events(reference));
    }

    @PostMapping
    Vendor create(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestBody VendorRequest request) {
        return vendors.create(request.details(), staff.requirePermission(authorization, StaffPermission.VENDORS_MANAGE));
    }

    @PutMapping("/{reference}")
    Vendor update(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference,
            @RequestBody VendorRequest request) {
        return vendors.update(reference, request.version() == null ? -1 : request.version(), request.details(), staff.requirePermission(authorization, StaffPermission.VENDORS_MANAGE));
    }

    @PutMapping("/{reference}/active")
    Vendor setActive(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference,
            @RequestBody ActiveRequest request) {
        return vendors.setActive(reference, request.active(), staff.requirePermission(authorization, StaffPermission.VENDORS_MANAGE));
    }
}
