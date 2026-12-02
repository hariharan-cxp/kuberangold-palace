package com.kuberangold.palace.staff;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/** Staff → Overview. Any signed-in staff member; the sections returned follow their role's permissions. */
@RestController
class StaffOverviewController {
    private final StaffSessionService staff;
    private final StaffOverviewService overview;

    StaffOverviewController(StaffSessionService staff, StaffOverviewService overview) {
        this.staff = staff;
        this.overview = overview;
    }

    @GetMapping("/staff-api/overview")
    StaffOverviewService.Overview overview(@RequestHeader(value = "Authorization", required = false) String authorization) {
        StaffMember member = staff.ready(authorization);
        return overview.overview(member);
    }
}
