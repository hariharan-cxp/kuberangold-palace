package com.kuberangold.palace.customer;

import com.kuberangold.palace.staff.StaffPermission;
import com.kuberangold.palace.staff.StaffSessionService;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Read-only support view of KuberanGold link outcomes. Mobile numbers are masked. */
@RestController
@RequestMapping("/staff-api/customers")
class StaffCustomerController {
    private final StaffSessionService staff;
    private final JdbcTemplate db;

    StaffCustomerController(StaffSessionService staff, JdbcTemplate db) {
        this.staff = staff;
        this.db = db;
    }

    record CustomerLinkRow(UUID customerId, String mobile, Instant joinedAt, String status, UUID kuberangoldCustomerId,
            UUID conflictingCustomerId, Integer attempts, String lastError, Instant checkedAt, Instant nextCheckAt,
            String reference, String fullName, long orderCount) {}

    @GetMapping
    List<CustomerLinkRow> customers(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "") String status) {
        staff.requirePermission(authorization, StaffPermission.CUSTOMERS_VIEW);
        return db.query("""
            select c.id, c.mobile, c.created_at, coalesce(l.status, 'not_checked'), l.kuberangold_customer_id, l.conflicting_customer_id,
                l.attempts, l.last_error, l.checked_at, l.next_check_at, c.reference, c.full_name,
                (select count(*) from palace.customer_order o where o.customer_id = c.id)
            from palace.customer c left join palace.customer_link l on l.customer_id = c.id
            where ? = '' or coalesce(l.status, 'not_checked') = ? order by c.created_at desc limit 200
            """, (rs, i) -> new CustomerLinkRow(rs.getObject(1, UUID.class), mask(rs.getString(2)), rs.getTimestamp(3).toInstant(),
                rs.getString(4), rs.getObject(5, UUID.class), rs.getObject(6, UUID.class), (Integer) rs.getObject(7), rs.getString(8),
                rs.getTimestamp(9) == null ? null : rs.getTimestamp(9).toInstant(),
                rs.getTimestamp(10) == null ? null : rs.getTimestamp(10).toInstant(), rs.getString(11), rs.getString(12), rs.getLong(13)),
                status, status);
    }

    static String mask(String mobile) {
        return mobile.length() < 7 ? "••••" : mobile.substring(0, 5) + "•••••" + mobile.substring(mobile.length() - 3);
    }
}
