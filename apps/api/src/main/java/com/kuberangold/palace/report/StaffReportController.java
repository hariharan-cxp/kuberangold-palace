package com.kuberangold.palace.report;

import com.kuberangold.palace.staff.StaffPermission;
import com.kuberangold.palace.staff.StaffSessionService;
import java.time.LocalDate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Staff → Sales report. For anyone who can view orders. */
@RestController
class StaffReportController {
    private final StaffSessionService staff;
    private final SalesReportService reports;

    StaffReportController(StaffSessionService staff, SalesReportService reports) {
        this.staff = staff;
        this.reports = reports;
    }

    @GetMapping("/staff-api/reports/sales")
    SalesReportService.Report sales(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam LocalDate from, @RequestParam LocalDate to) {
        staff.requirePermission(authorization, StaffPermission.ORDERS_VIEW);
        return reports.report(from, to);
    }
}
