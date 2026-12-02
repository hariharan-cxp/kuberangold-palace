package com.kuberangold.palace.settings;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Store settings edited by Admin. Each changed value is recorded with the previous value and a reason.
 * Manual payment can be switched on only when every bank detail except the branch is filled in.
 */
@Service
public class PalaceSettingsService {
    private static final List<String> MANUAL_KEYS = List.of("manual_payment.account_name", "manual_payment.account_number",
        "manual_payment.ifsc", "manual_payment.bank_name", "manual_payment.branch", "manual_payment.upi_id");
    private final JdbcTemplate db;

    PalaceSettingsService(JdbcTemplate db) {
        this.db = db;
    }

    /** The seller printed on tax invoices. Present only when every detail is filled in. */
    public record SellerDetails(String legalName, String address, String state, String gstin, String pan) {}

    public Optional<SellerDetails> sellerDetails() {
        Map<String, String> v = values();
        SellerDetails seller = new SellerDetails(v.getOrDefault("seller.legal_name", ""), v.getOrDefault("seller.address", ""),
            v.getOrDefault("seller.state", ""), v.getOrDefault("seller.gstin", ""), v.getOrDefault("seller.pan", ""));
        boolean complete = !seller.legalName().isEmpty() && !seller.address().isEmpty() && !seller.state().isEmpty() && !seller.gstin().isEmpty();
        return complete ? Optional.of(seller) : Optional.empty();
    }

    public record Setting(String key, String value, String updatedBy, Instant updatedAt) {}
    public record SettingEvent(String key, String previous, String value, String reason, String staffEmail, Instant createdAt) {}

    public List<Setting> all() {
        return db.query("select key, value, updated_by, updated_at from palace.palace_setting order by key",
            (rs, i) -> new Setting(rs.getString(1), rs.getString(2), rs.getString(3), rs.getTimestamp(4).toInstant()));
    }

    public List<SettingEvent> events() {
        return db.query("select key, previous, value, reason, staff_email, created_at from palace.palace_setting_event order by id desc limit 100",
            (rs, i) -> new SettingEvent(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5), rs.getTimestamp(6).toInstant()));
    }

    /** Present only when Manual payment is switched on and complete; customers never see partial details. */
    public Optional<ManualPaymentDetails> manualPaymentDetails() {
        Map<String, String> v = values();
        if (!"true".equals(v.get("manual_payment.enabled"))) return Optional.empty();
        return Optional.of(new ManualPaymentDetails(v.get("manual_payment.account_name"), v.get("manual_payment.account_number"),
            v.get("manual_payment.ifsc"), v.get("manual_payment.bank_name"), v.get("manual_payment.branch"), v.get("manual_payment.upi_id")));
    }

    @Transactional
    public List<Setting> update(Map<String, String> changes, String reason, String actor) {
        String why = reason == null ? "" : reason.strip();
        if (why.length() < 3 || why.length() > 200) throw bad("Give a short reason for this change.");
        if (changes == null || changes.isEmpty()) throw bad("Nothing to change.");
        db.queryForList("select key from palace.palace_setting for update", String.class);
        Map<String, String> current = values();
        Map<String, String> next = new LinkedHashMap<>(current);
        for (var entry : changes.entrySet()) {
            if (!current.containsKey(entry.getKey())) throw bad("Unknown setting: " + entry.getKey());
            next.put(entry.getKey(), clean(entry.getKey(), entry.getValue()));
        }
        if ("true".equals(next.get("manual_payment.enabled"))) {
            for (String key : MANUAL_KEYS) {
                if (!key.endsWith("branch") && next.get(key).isEmpty()) throw bad("Fill in every bank detail before switching Manual payment on.");
            }
        }
        for (var entry : next.entrySet()) {
            String before = current.get(entry.getKey());
            if (before.equals(entry.getValue())) continue;
            db.update("update palace.palace_setting set value = ?, updated_by = ?, updated_at = now() where key = ?", entry.getValue(), actor, entry.getKey());
            db.update("insert into palace.palace_setting_event (key, previous, value, reason, staff_email) values (?, ?, ?, ?, ?)",
                entry.getKey(), before, entry.getValue(), why, actor);
        }
        return all();
    }

    private Map<String, String> values() {
        Map<String, String> map = new LinkedHashMap<>();
        db.query("select key, value from palace.palace_setting order by key", rs -> { map.put(rs.getString(1), rs.getString(2)); });
        return map;
    }

    private static String clean(String key, String raw) {
        String value = raw == null ? "" : raw.strip().replaceAll("\\s+", " ");
        switch (key) {
            case "manual_payment.enabled" -> {
                if (!value.equals("true") && !value.equals("false")) throw bad("Choose on or off for Manual payment.");
            }
            case "manual_payment.account_number" -> {
                value = value.replace(" ", "");
                if (!value.isEmpty() && !value.matches("[0-9]{6,20}")) throw bad("Enter the account number: 6 to 20 digits.");
            }
            case "manual_payment.ifsc" -> {
                value = value.toUpperCase(Locale.ROOT);
                if (!value.isEmpty() && !value.matches("[A-Z]{4}0[A-Z0-9]{6}")) throw bad("Enter a valid 11-character IFSC, for example SBIN0001234.");
            }
            case "manual_payment.upi_id" -> {
                value = value.toLowerCase(Locale.ROOT);
                if (!value.isEmpty() && !value.matches("[a-z0-9._-]{2,256}@[a-z]{2,64}")) throw bad("Enter a valid UPI ID, for example palace@bank.");
            }
            case "seller.gstin" -> {
                value = value.toUpperCase(Locale.ROOT);
                if (!value.isEmpty() && !value.matches("[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]")) throw bad("Enter a valid 15-character GSTIN, for example 33ABCDE1234F1Z5.");
            }
            case "seller.pan" -> {
                value = value.toUpperCase(Locale.ROOT);
                if (!value.isEmpty() && !value.matches("[A-Z]{5}[0-9]{4}[A-Z]")) throw bad("Enter a valid PAN, for example ABCDE1234F.");
            }
            case "seller.state" -> {
                if (!value.isEmpty() && !com.kuberangold.palace.customer.CustomerAddressValidator.STATES.contains(value)) throw bad("Choose the seller's state.");
            }
            case "seller.address" -> {
                if (value.length() > 250) throw bad("Keep the address under 250 characters.");
            }
            default -> {
                if (value.length() > 80) throw bad("Keep each detail under 80 characters.");
            }
        }
        return value;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
