package com.kuberangold.palace.shipping;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * PIN serviceability and staff delivery rules. Precedence (D8): an exact PIN rule decides, and an
 * inactive one blocks delivery; otherwise an active '*' rule applies; otherwise not serviceable.
 */
@Service
public class DeliveryService {
    private static final BigDecimal MAX_FEE = new BigDecimal("100000");
    private static final RowMapper<DeliveryPin> ROW = (rs, i) -> new DeliveryPin(rs.getString("pin"),
        rs.getBigDecimal("fee").toPlainString(), rs.getBoolean("active"), rs.getInt("version"), rs.getString("updated_by"),
        rs.getTimestamp("updated_at").toInstant());

    private final JdbcTemplate db;

    DeliveryService(JdbcTemplate db) {
        this.db = db;
    }

    public DeliveryCheck check(String rawPin) {
        String pin = rawPin == null ? "" : rawPin.strip();
        if (!pin.matches("[1-9][0-9]{5}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid 6-digit PIN code.");
        List<DeliveryPin> rules = db.query("""
            select * from palace.delivery_pin where pin = ? or pin = '*' order by (pin = '*')
            """, ROW, pin);
        DeliveryPin rule = rules.isEmpty() ? null : rules.getFirst();
        if (rule == null || !rule.active()) {
            return new DeliveryCheck(pin, false, null, rule == null ? "none" : rule.pin() + "@" + rule.version());
        }
        return new DeliveryCheck(pin, true, rule.fee(), rule.pin() + "@" + rule.version());
    }

    List<DeliveryPin> list(String query, String status) {
        String pinQuery = query == null ? "" : query.strip();
        return db.query("""
            select * from palace.delivery_pin
            where (? = '' or pin like ? || '%') and (? = '' or active = (? = 'active'))
            order by (pin = '*') desc, pin
            """, ROW, pinQuery, pinQuery, status == null ? "" : status, status == null ? "" : status);
    }

    List<DeliveryPinEvent> events(String pin) {
        return db.query("""
            select event_type, previous_fee, fee, active, reason, staff_email, occurred_at
            from palace.delivery_pin_event where pin = ? order by id desc limit 100
            """, (rs, i) -> new DeliveryPinEvent(rs.getString(1), rs.getBigDecimal(2) == null ? null : rs.getBigDecimal(2).toPlainString(),
                rs.getBigDecimal(3).toPlainString(), rs.getBoolean(4), rs.getString(5), rs.getString(6), rs.getTimestamp(7).toInstant()), pin);
    }

    /** Creates a rule (version 0) or updates one at the given version, writing history in the same transaction. */
    @Transactional
    public DeliveryPin save(String rawPin, String rawFee, boolean active, String rawReason, int version, String actor) {
        String pin = rawPin == null ? "" : rawPin.strip();
        if (!pin.equals("*") && !pin.matches("[1-9][0-9]{5}")) throw invalid("Enter a 6-digit PIN code, or * for all other PIN codes.");
        BigDecimal fee = fee(rawFee);
        String reason = rawReason == null ? "" : rawReason.strip();
        if (reason.isEmpty() || reason.length() > 250) throw invalid("Enter a reason for this change.");
        List<DeliveryPin> current = db.query("select * from palace.delivery_pin where pin = ? for update", ROW, pin);
        if (version == 0) {
            if (!current.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT, "PIN code " + pin + " already exists. Edit it instead.");
            db.update("insert into palace.delivery_pin (pin, fee, active, updated_by) values (?, ?, ?, ?)", pin, fee, active, actor);
            event(pin, "created", null, fee, active, reason, actor);
        } else {
            if (current.isEmpty() || current.getFirst().version() != version) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This PIN code changed since you opened it. Reload and try again.");
            }
            DeliveryPin previous = current.getFirst();
            BigDecimal previousFee = new BigDecimal(previous.fee());
            boolean feeChanged = previousFee.compareTo(fee) != 0;
            boolean activeChanged = previous.active() != active;
            if (!feeChanged && !activeChanged) throw invalid("Nothing changed.");
            db.update("update palace.delivery_pin set fee = ?, active = ?, version = version + 1, updated_by = ?, updated_at = now() where pin = ?",
                fee, active, actor, pin);
            String type = feeChanged && activeChanged ? "updated" : feeChanged ? "fee_changed" : active ? "activated" : "deactivated";
            event(pin, type, previousFee, fee, active, reason, actor);
        }
        return db.query("select * from palace.delivery_pin where pin = ?", ROW, pin).getFirst();
    }

    private void event(String pin, String type, BigDecimal previousFee, BigDecimal fee, boolean active, String reason, String actor) {
        db.update("""
            insert into palace.delivery_pin_event (pin, event_type, previous_fee, fee, active, reason, staff_email)
            values (?, ?, ?, ?, ?, ?, ?)
            """, pin, type, previousFee, fee, active, reason, actor);
    }

    private static BigDecimal fee(String raw) {
        try {
            BigDecimal fee = new BigDecimal(raw == null ? "" : raw.strip());
            if (fee.signum() < 0 || fee.scale() > 2 || fee.compareTo(MAX_FEE) > 0) throw new NumberFormatException();
            return fee.setScale(2);
        } catch (NumberFormatException exception) {
            throw invalid("Enter a delivery fee in rupees from 0 to 100000, with at most two decimals.");
        }
    }

    private static ResponseStatusException invalid(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
