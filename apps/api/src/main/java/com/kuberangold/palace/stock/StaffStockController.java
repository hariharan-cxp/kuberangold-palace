package com.kuberangold.palace.stock;

import com.kuberangold.palace.staff.StaffMember;
import com.kuberangold.palace.staff.StaffPermission;
import com.kuberangold.palace.staff.StaffSessionService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Staff → Stock and Staff → Stock receipts. Unit costs are shown only with vendors.cost.view. */
@RestController
@RequestMapping("/staff-api")
class StaffStockController {
    private final StockService stock;
    private final StaffSessionService staff;

    StaffStockController(StockService stock, StaffSessionService staff) {
        this.stock = stock;
        this.staff = staff;
    }

    record AdjustmentRequest(Integer change, String reason) {}
    record ReceiptRequest(String vendorReference, String supplierReference, LocalDate receivedOn, String notes, List<StockService.ReceiptLine> lines) {}

    private StaffMember viewer(String authorization) {
        return staff.requireAny(authorization, StaffPermission.STOCK_ADJUST, StaffPermission.STOCK_RECEIVE, StaffPermission.CATALOG_MANAGE);
    }

    @GetMapping("/stock")
    List<StockLevel> levels(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "") String query) {
        return stock.levels(query, viewer(authorization).can(StaffPermission.VENDORS_COST_VIEW));
    }

    @GetMapping("/stock/{sku}/movements")
    List<StockMovement> movements(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String sku) {
        viewer(authorization);
        return stock.movements(sku);
    }

    @PostMapping("/stock/{sku}/adjustments")
    StockMovement adjust(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String sku,
            @RequestBody AdjustmentRequest request) {
        return stock.adjust(sku, request.change(), request.reason(), staff.requirePermission(authorization, StaffPermission.STOCK_ADJUST));
    }

    @GetMapping("/stock-receipts")
    List<StockService.ReceiptSummary> receipts(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "") String query) {
        staff.requireAny(authorization, StaffPermission.STOCK_RECEIVE, StaffPermission.VENDORS_MANAGE);
        return stock.receipts(query);
    }

    @GetMapping("/stock-receipts/{reference}")
    StockReceipt receipt(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        StaffMember member = staff.requireAny(authorization, StaffPermission.STOCK_RECEIVE, StaffPermission.VENDORS_MANAGE);
        return stock.receipt(reference, member.can(StaffPermission.VENDORS_COST_VIEW));
    }

    @PostMapping("/stock-receipts")
    StockReceipt receive(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestBody ReceiptRequest request) {
        StaffMember member = staff.requireAny(authorization, StaffPermission.STOCK_RECEIVE);
        // Staff who can't see costs can't enter them either.
        List<StockService.ReceiptLine> lines = request.lines() == null || member.can(StaffPermission.VENDORS_COST_VIEW) ? request.lines()
            : request.lines().stream().map(l -> new StockService.ReceiptLine(l.sku(), l.quantity(), null)).toList();
        StockReceipt saved = stock.receive(request.vendorReference(), request.supplierReference(), request.receivedOn(), request.notes(),
            lines, member.email());
        return member.can(StaffPermission.VENDORS_COST_VIEW) ? saved : stock.receipt(saved.reference(), false);
    }
}
