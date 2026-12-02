package com.kuberangold.palace.customer;

import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Saved addresses, always filtered by the signed-in customer. Another customer's address answers 404.
 * Each customer keeps at most one default; the first address becomes the default.
 */
@Service
public class CustomerAddressService {
    static final int MAX_ADDRESSES = 10;
    private static final RowMapper<CustomerAddress> ROW = (rs, i) -> new CustomerAddress(rs.getObject("id", UUID.class),
        rs.getString("full_name"), rs.getString("mobile"), rs.getString("line1"), rs.getString("line2"), rs.getString("landmark"),
        rs.getString("city"), rs.getString("state"), rs.getString("pin"), rs.getBoolean("is_default"),
        rs.getString("address_type"));

    private final JdbcTemplate db;

    CustomerAddressService(JdbcTemplate db) {
        this.db = db;
    }

    public List<CustomerAddress> list(UUID customerId) {
        return db.query("""
            select * from palace.customer_address where customer_id = ? and deleted_at is null
            order by is_default desc, updated_at desc
            """, ROW, customerId);
    }

    /** The customer's own live address, or 404. */
    public CustomerAddress owned(UUID customerId, UUID addressId) {
        return db.query("select * from palace.customer_address where id = ? and customer_id = ? and deleted_at is null",
            ROW, addressId, customerId).stream().findFirst().orElseThrow(CustomerAddressService::notFound);
    }

    @Transactional
    public CustomerAddress create(UUID customerId, CustomerAddress input) {
        CustomerAddress address = CustomerAddressValidator.validate(input);
        lockCustomer(customerId);
        int existing = db.queryForObject("select count(*) from palace.customer_address where customer_id = ? and deleted_at is null",
            Integer.class, customerId);
        if (existing >= MAX_ADDRESSES) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You can save up to " + MAX_ADDRESSES + " addresses. Remove one first.");
        }
        boolean makeDefault = address.isDefault() || existing == 0;
        if (makeDefault) clearDefault(customerId);
        UUID id = UUID.randomUUID();
        db.update("""
            insert into palace.customer_address (id, customer_id, full_name, mobile, line1, line2, landmark, city, state, pin, is_default, address_type)
            values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, id, customerId, address.fullName(), address.mobile(), address.line1(), address.line2(), address.landmark(),
            address.city(), address.state(), address.pin(), makeDefault, address.addressType());
        return owned(customerId, id);
    }

    @Transactional
    public CustomerAddress update(UUID customerId, UUID addressId, CustomerAddress input) {
        CustomerAddress address = CustomerAddressValidator.validate(input);
        lockCustomer(customerId);
        CustomerAddress current = owned(customerId, addressId);
        // The default can move to another address but not be switched off directly, so one always remains.
        boolean makeDefault = address.isDefault() || current.isDefault();
        if (makeDefault && !current.isDefault()) clearDefault(customerId);
        db.update("""
            update palace.customer_address set full_name = ?, mobile = ?, line1 = ?, line2 = ?, landmark = ?, city = ?, state = ?,
                pin = ?, is_default = ?, address_type = ?, updated_at = now() where id = ? and customer_id = ?
            """, address.fullName(), address.mobile(), address.line1(), address.line2(), address.landmark(), address.city(),
            address.state(), address.pin(), makeDefault, address.addressType(), addressId, customerId);
        return owned(customerId, addressId);
    }

    @Transactional
    public void remove(UUID customerId, UUID addressId) {
        lockCustomer(customerId);
        CustomerAddress current = owned(customerId, addressId);
        db.update("update palace.customer_address set deleted_at = now(), is_default = false where id = ? and customer_id = ?",
            addressId, customerId);
        if (current.isDefault()) {
            db.update("""
                update palace.customer_address set is_default = true where id = (
                    select id from palace.customer_address where customer_id = ? and deleted_at is null order by updated_at desc limit 1)
                """, customerId);
        }
    }

    private void clearDefault(UUID customerId) {
        db.update("update palace.customer_address set is_default = false where customer_id = ? and is_default", customerId);
    }

    /** Serialises address changes per customer so the address limit and single default hold under concurrency. */
    private void lockCustomer(UUID customerId) {
        db.queryForList("select id from palace.customer where id = ? for update", UUID.class, customerId);
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Address not found.");
    }
}
