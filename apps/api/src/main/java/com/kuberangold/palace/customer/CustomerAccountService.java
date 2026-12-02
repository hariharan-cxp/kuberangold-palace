package com.kuberangold.palace.customer;

import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** The My Palace summary: verified mobile, link status and counts, all scoped to one customer. */
@Service
class CustomerAccountService {
    private final JdbcTemplate db;
    private final CustomerLinkService links;

    CustomerAccountService(JdbcTemplate db, CustomerLinkService links) {
        this.db = db;
        this.links = links;
    }

    record Counts(int bag, int wishlist, int addresses) {}
    /** name is the full name on the default (or latest) saved address, null until one exists. */
    record Account(String mobile, String name, CustomerLinkService.LinkStatus link, Counts counts) {}

    Account account(UUID customerId) {
        links.refreshIfDue(customerId);
        String mobile = db.queryForObject("select mobile from palace.customer where id = ?", String.class, customerId);
        // The profile name wins; before a profile exists, the latest saved address supplies one.
        String name = db.queryForList("""
            select coalesce(c.full_name, (select a.full_name from palace.customer_address a where a.customer_id = c.id
                and a.deleted_at is null order by a.is_default desc, a.updated_at desc limit 1))
            from palace.customer c where c.id = ?
            """, String.class, customerId).stream().filter(java.util.Objects::nonNull).findFirst().orElse(null);
        return new Account(mobile, name, links.status(customerId), counts(customerId));
    }

    Counts counts(UUID customerId) {
        return db.queryForObject("""
            select (select coalesce(sum(l.quantity), 0) from palace.bag b join palace.bag_line l on l.bag_id = b.id where b.customer_id = ?),
                   (select count(*) from palace.wishlist_item w join palace.product p on p.slug = w.product_slug
                        where w.customer_id = ? and p.status = 'published'),
                   (select count(*) from palace.customer_address where customer_id = ? and deleted_at is null)
            """, (rs, i) -> new Counts(rs.getInt(1), rs.getInt(2), rs.getInt(3)), customerId, customerId, customerId);
    }
}
