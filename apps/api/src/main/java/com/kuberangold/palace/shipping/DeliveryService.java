package com.kuberangold.palace.shipping;

import com.kuberangold.palace.settings.PalaceSettingsService;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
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
    private static final int MAX_BULK = 1000;
    private static final RowMapper<DeliveryPin> ROW = (rs, i) -> new DeliveryPin(rs.getString("pin"),
        rs.getBigDecimal("fee").toPlainString(), rs.getBoolean("active"), rs.getInt("version"), rs.getString("updated_by"),
        rs.getTimestamp("updated_at").toInstant(), rs.getString("area"), 0, null);
    /** Staff lists: each rule with its order count and the name of who last changed it. */
    private static final String STAFF_SELECT = """
        select p.*, (select count(*) from palace.customer_order o where o.shipping_address->>'pin' = p.pin) as order_count,
            (select s.full_name from palace.staff s where s.email = p.updated_by) as updated_by_name
        from palace.delivery_pin p
        """;
    private static final RowMapper<DeliveryPin> STAFF_ROW = (rs, i) -> new DeliveryPin(rs.getString("pin"),
        rs.getBigDecimal("fee").toPlainString(), rs.getBoolean("active"), rs.getInt("version"), rs.getString("updated_by"),
        rs.getTimestamp("updated_at").toInstant(), rs.getString("area"), rs.getLong("order_count"), rs.getString("updated_by_name"));

    private final JdbcTemplate db;
    private final PalaceSettingsService settings;

    DeliveryService(JdbcTemplate db, PalaceSettingsService settings) {
        this.db = db;
        this.settings = settings;
    }

    /** Staff "Check a PIN code": the answer a customer gets, which rule gives it, and how many orders went there. */
    PinLookup lookup(String rawPin) {
        DeliveryCheck check = check(rawPin);
        List<DeliveryPin> rules = db.query(STAFF_SELECT + " where p.pin = ? or p.pin = '*' order by (p.pin = '*')", STAFF_ROW, check.pin());
        DeliveryPin own = rules.stream().filter(r -> r.pin().equals(check.pin())).findFirst().orElse(null);
        DeliveryPin fallback = rules.stream().filter(r -> r.pin().equals("*")).findFirst().orElse(null);
        String decidedBy = own != null ? (own.active() ? "listed" : "blocked") : fallback != null && fallback.active() ? "fallback" : "none";
        Long orders = db.queryForObject("select count(*) from palace.customer_order where shipping_address->>'pin' = ?", Long.class, check.pin());
        return new PinLookup(check.pin(), check.serviceable(), check.fee(), decidedBy, own == null ? "" : own.area(), orders == null ? 0 : orders,
            settings.freeDeliveryAbove().map(BigDecimal::toPlainString).orElse(null));
    }

    /**
     * Adds many PIN codes with one fee, area and status. pins is free text: codes and ranges such as 641001-641050, separated
     * by commas, spaces or new lines. PIN codes already listed are reported and left as they are.
     */
    @Transactional
    BulkResult addMany(String pins, String rawFee, String rawArea, boolean active, String rawReason, String actor) {
        Set<String> wanted = new LinkedHashSet<>();
        String text = (pins == null ? "" : pins).replaceAll("\\s*[-–]\\s*", "-");
        for (String token : text.split("[\\s,;]+")) {
            if (token.isBlank()) continue;
            String[] range = token.split("[-–]");
            if (range.length == 2 && range[0].matches("[1-9][0-9]{5}") && range[1].matches("[1-9][0-9]{5}")) {
                int from = Integer.parseInt(range[0]), to = Integer.parseInt(range[1]);
                if (to < from) throw invalid("In " + token + ", put the smaller PIN code first.");
                if (to - from >= MAX_BULK) throw invalid("Add at most " + MAX_BULK + " PIN codes at a time.");
                for (int pin = from; pin <= to; pin++) wanted.add(String.valueOf(pin));
            } else if (token.matches("[1-9][0-9]{5}")) {
                wanted.add(token);
            } else {
                throw invalid("\"" + token + "\" isn't a 6-digit PIN code or a range like 641001-641050.");
            }
            if (wanted.size() > MAX_BULK) throw invalid("Add at most " + MAX_BULK + " PIN codes at a time.");
        }
        if (wanted.isEmpty()) throw invalid("Enter at least one PIN code.");
        BigDecimal fee = fee(rawFee);
        String area = area(rawArea);
        String reason = reason(rawReason);
        List<String> added = new ArrayList<>(), existing = new ArrayList<>();
        for (String pin : wanted) {
            int inserted = db.update("insert into palace.delivery_pin (pin, fee, active, updated_by, area) values (?, ?, ?, ?, ?) on conflict (pin) do nothing",
                pin, fee, active, actor, area);
            if (inserted == 0) { existing.add(pin); continue; }
            event(pin, "created", null, fee, active, reason, actor);
            added.add(pin);
        }
        return new BulkResult(added, existing);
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
        String like = "%" + pinQuery.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return db.query(STAFF_SELECT + """
             where (? = '' or p.pin like ? || '%' or p.area ilike ?) and (? = '' or p.active = (? = 'active'))
             order by (p.pin = '*') desc, p.pin
            """, STAFF_ROW, pinQuery, pinQuery, like, status == null ? "" : status, status == null ? "" : status);
    }

    List<DeliveryPinEvent> events(String pin) {
        return db.query("""
            select event_type, previous_fee, fee, active, reason,
                coalesce((select s.full_name from palace.staff s where s.email = e.staff_email), e.staff_email), occurred_at
            from palace.delivery_pin_event e where pin = ? order by id desc limit 100
            """, (rs, i) -> new DeliveryPinEvent(rs.getString(1), rs.getBigDecimal(2) == null ? null : rs.getBigDecimal(2).toPlainString(),
                rs.getBigDecimal(3).toPlainString(), rs.getBoolean(4), rs.getString(5), rs.getString(6), rs.getTimestamp(7).toInstant()), pin);
    }

    /** Creates a rule (version 0) or updates one at the given version, writing history in the same transaction. */
    @Transactional
    public DeliveryPin save(String rawPin, String rawFee, boolean active, String rawReason, int version, String actor) {
        return save(rawPin, rawFee, active, rawReason, version, actor, null);
    }

    /** As above, with the area name; a null area leaves it unchanged. */
    @Transactional
    public DeliveryPin save(String rawPin, String rawFee, boolean active, String rawReason, int version, String actor, String rawArea) {
        String pin = rawPin == null ? "" : rawPin.strip();
        if (!pin.equals("*") && !pin.matches("[1-9][0-9]{5}")) throw invalid("Enter a 6-digit PIN code, or * for all other PIN codes.");
        BigDecimal fee = fee(rawFee);
        String reason = reason(rawReason);
        String area = rawArea == null ? null : area(rawArea);
        if ("*".equals(pin) && area != null && !area.isEmpty()) throw invalid("The * rule covers every other PIN code, so it has no area name.");
        List<DeliveryPin> current = db.query("select * from palace.delivery_pin where pin = ? for update", ROW, pin);
        if (version == 0) {
            if (!current.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT, "PIN code " + pin + " already exists. Edit it instead.");
            db.update("insert into palace.delivery_pin (pin, fee, active, updated_by, area) values (?, ?, ?, ?, ?)", pin, fee, active, actor,
                area == null ? "" : area);
            event(pin, "created", null, fee, active, reason, actor);
        } else {
            if (current.isEmpty() || current.getFirst().version() != version) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This PIN code changed since you opened it. Reload and try again.");
            }
            DeliveryPin previous = current.getFirst();
            BigDecimal previousFee = new BigDecimal(previous.fee());
            boolean feeChanged = previousFee.compareTo(fee) != 0;
            boolean activeChanged = previous.active() != active;
            boolean areaChanged = area != null && !area.equals(previous.area());
            if (!feeChanged && !activeChanged && !areaChanged) throw invalid("Nothing changed.");
            db.update("""
                update palace.delivery_pin set fee = ?, active = ?, area = coalesce(?, area), version = version + 1, updated_by = ?, updated_at = now()
                where pin = ?""", fee, active, area, actor, pin);
            int changes = (feeChanged ? 1 : 0) + (activeChanged ? 1 : 0) + (areaChanged ? 1 : 0);
            String type = changes > 1 ? "updated" : feeChanged ? "fee_changed" : areaChanged ? "area_changed" : active ? "activated" : "deactivated";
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

    private static String reason(String raw) {
        String reason = raw == null ? "" : raw.strip();
        if (reason.isEmpty() || reason.length() > 250) throw invalid("Enter a reason for this change.");
        return reason;
    }

    private static String area(String raw) {
        String area = raw == null ? "" : raw.strip().replaceAll("\\s+", " ");
        if (area.length() > 80) throw invalid("Keep the area name under 80 characters.");
        return area;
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
