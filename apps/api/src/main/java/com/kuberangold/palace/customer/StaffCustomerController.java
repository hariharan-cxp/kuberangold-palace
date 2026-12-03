package com.kuberangold.palace.customer;

import com.kuberangold.palace.staff.StaffPermission;
import com.kuberangold.palace.staff.StaffSessionService;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Staff's read-only view of Palace customers: profile, order totals, saved addresses and the KuberanGold link outcome. Mobile
 * numbers (the customer's and on addresses) are masked. The one action is "Check again" on the KuberanGold link.
 */
@RestController
@RequestMapping("/staff-api/customers")
class StaffCustomerController {
    private final StaffSessionService staff;
    private final JdbcTemplate db;
    private final CustomerLinkService links;

    StaffCustomerController(StaffSessionService staff, JdbcTemplate db, CustomerLinkService links) {
        this.staff = staff;
        this.db = db;
        this.links = links;
    }

    /** totalSpent counts paid orders only; lastOrderAt is the latest order placed, whatever happened to it. */
    record CustomerLinkRow(UUID customerId, String mobile, Instant joinedAt, String status, UUID kuberangoldCustomerId,
            UUID conflictingCustomerId, Integer attempts, String lastError, Instant checkedAt, Instant nextCheckAt,
            String reference, String fullName, long orderCount, String totalSpent, Instant lastOrderAt) {}

    record Address(String label, String fullName, String mobile, String line1, String line2, String landmark, String city, String state,
            String pin, boolean isDefault) {}

    record CustomerDetail(CustomerLinkRow customer, String email, List<Address> addresses, long wishlistCount, long returnCount,
            long paidOrderCount, boolean locked, Instant lockedUntil, Instant passwordChangedAt) {}

    private static final String SELECT = """
        select c.id, c.mobile, c.created_at, coalesce(l.status, 'not_checked'), l.kuberangold_customer_id, l.conflicting_customer_id,
            l.attempts, l.last_error, l.checked_at, l.next_check_at, c.reference, c.full_name,
            (select count(*) from palace.customer_order o where o.customer_id = c.id),
            (select coalesce(sum(o.amount_payable), 0) from palace.customer_order o where o.customer_id = c.id and o.status = 'paid'),
            (select max(o.placed_at) from palace.customer_order o where o.customer_id = c.id)
        from palace.customer c left join palace.customer_link l on l.customer_id = c.id
        """;

    /**
     * Customers newest first, at most 200. The search covers every customer: KP-CUS number, name, email or the mobile's last
     * digits (at least 3, since the rest is masked).
     */
    @GetMapping
    List<CustomerLinkRow> customers(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "") String status, @RequestParam(defaultValue = "") String query) {
        staff.requirePermission(authorization, StaffPermission.CUSTOMERS_VIEW);
        String text = query.strip();
        String like = "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        String digits = text.replaceAll("\\D", "");
        return db.query(SELECT + """
             where (? = '' or coalesce(l.status, 'not_checked') = ?)
               and (? = '' or c.reference ilike ? or c.full_name ilike ? or c.email ilike ? or (length(?) >= 3 and c.mobile like ?))
             order by c.created_at desc limit 200
            """, StaffCustomerController::row, status, status, text, like, like, like, digits, "%" + digits);
    }

    @GetMapping("/{reference}")
    CustomerDetail customer(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        staff.requirePermission(authorization, StaffPermission.CUSTOMERS_VIEW);
        return detail(reference);
    }

    /** Looks the customer up in KuberanGold now. Not for a conflict, which needs someone to resolve it by hand. */
    @PostMapping("/{reference}/link-check")
    CustomerDetail checkLink(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        staff.requirePermission(authorization, StaffPermission.CUSTOMERS_VIEW);
        CustomerDetail detail = detail(reference);
        String status = detail.customer().status();
        if ("linked".equals(status) || "conflict".equals(status)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "linked".equals(status) ? "This customer is already linked."
                : "A conflict needs to be resolved by hand; checking again won't change it.");
        }
        if (!links.checkNow(detail.customer().customerId())) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "KuberanGold lookups are turned off in this environment.");
        }
        return detail(reference);
    }

    private CustomerDetail detail(String reference) {
        CustomerLinkRow row = db.query(SELECT + " where upper(c.reference) = upper(?)", StaffCustomerController::row, reference)
            .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found."));
        UUID id = row.customerId();
        List<Address> addresses = db.query("""
            select address_type, full_name, mobile, line1, line2, landmark, city, state, pin, is_default
            from palace.customer_address where customer_id = ? and deleted_at is null order by is_default desc, created_at
            """, (rs, i) -> new Address(rs.getString(1), rs.getString(2), mask(rs.getString(3)), rs.getString(4), rs.getString(5),
                rs.getString(6), rs.getString(7), rs.getString(8), rs.getString(9), rs.getBoolean(10)), id);
        return db.queryForObject("""
            select c.email, (select count(*) from palace.wishlist_item w where w.customer_id = c.id),
                (select count(*) from palace.order_return r join palace.customer_order o on o.id = r.order_id where o.customer_id = c.id),
                (select count(*) from palace.customer_order o where o.customer_id = c.id and o.status = 'paid'),
                c.password_locked_until, c.password_changed_at, coalesce(c.password_locked_until > now(), false)
            from palace.customer c where c.id = ?
            """, (rs, i) -> {
                Instant until = instant(rs, 5);
                return new CustomerDetail(row, rs.getString(1), addresses, rs.getLong(2), rs.getLong(3), rs.getLong(4),
                    rs.getBoolean(7), until, instant(rs, 6));
            }, id);
    }

    private static CustomerLinkRow row(ResultSet rs, int i) throws SQLException {
        return new CustomerLinkRow(rs.getObject(1, UUID.class), mask(rs.getString(2)), rs.getTimestamp(3).toInstant(),
            rs.getString(4), rs.getObject(5, UUID.class), rs.getObject(6, UUID.class), (Integer) rs.getObject(7), rs.getString(8),
            instant(rs, 9), instant(rs, 10), rs.getString(11), rs.getString(12), rs.getLong(13), rs.getBigDecimal(14).toPlainString(), instant(rs, 15));
    }

    private static Instant instant(ResultSet rs, int column) throws SQLException {
        return rs.getTimestamp(column) == null ? null : rs.getTimestamp(column).toInstant();
    }

    static String mask(String mobile) {
        return mobile == null || mobile.length() < 7 ? "••••" : mobile.substring(0, 5) + "•••••" + mobile.substring(mobile.length() - 3);
    }
}
