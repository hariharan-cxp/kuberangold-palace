package com.kuberangold.palace.settings;

import java.math.BigDecimal;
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

    /** Free delivery when the items in the bag total at least this much; empty when the setting is blank (off). */
    public Optional<BigDecimal> freeDeliveryAbove() {
        String value = values().getOrDefault("delivery.free_above", "");
        return value.isEmpty() ? Optional.empty() : Optional.of(new BigDecimal(value));
    }

    /** What the storefront shows customers: the free-delivery amount and contact details. Blank values are null. */
    public record StoreInfo(String freeDeliveryAbove, String supportPhone, String whatsapp, String supportEmail, String hours) {}

    public StoreInfo storeInfo() {
        Map<String, String> v = values();
        java.util.function.Function<String, String> get = key -> { String s = v.getOrDefault(key, ""); return s.isEmpty() ? null : s; };
        return new StoreInfo(get.apply("delivery.free_above"), get.apply("store.support_phone"), get.apply("store.whatsapp"),
            get.apply("store.support_email"), get.apply("store.hours"));
    }

    /** GST state codes: the first two digits of a GSTIN name the state it was registered in. */
    private static final Map<String, String> GST_STATE_CODES = Map.ofEntries(
        Map.entry("01", "Jammu and Kashmir"), Map.entry("02", "Himachal Pradesh"), Map.entry("03", "Punjab"), Map.entry("04", "Chandigarh"),
        Map.entry("05", "Uttarakhand"), Map.entry("06", "Haryana"), Map.entry("07", "Delhi"), Map.entry("08", "Rajasthan"),
        Map.entry("09", "Uttar Pradesh"), Map.entry("10", "Bihar"), Map.entry("11", "Sikkim"), Map.entry("12", "Arunachal Pradesh"),
        Map.entry("13", "Nagaland"), Map.entry("14", "Manipur"), Map.entry("15", "Mizoram"), Map.entry("16", "Tripura"),
        Map.entry("17", "Meghalaya"), Map.entry("18", "Assam"), Map.entry("19", "West Bengal"), Map.entry("20", "Jharkhand"),
        Map.entry("21", "Odisha"), Map.entry("22", "Chhattisgarh"), Map.entry("23", "Madhya Pradesh"), Map.entry("24", "Gujarat"),
        Map.entry("25", "Dadra and Nagar Haveli and Daman and Diu"), Map.entry("26", "Dadra and Nagar Haveli and Daman and Diu"),
        Map.entry("27", "Maharashtra"), Map.entry("29", "Karnataka"), Map.entry("30", "Goa"), Map.entry("31", "Lakshadweep"),
        Map.entry("32", "Kerala"), Map.entry("33", "Tamil Nadu"), Map.entry("34", "Puducherry"), Map.entry("35", "Andaman and Nicobar Islands"),
        Map.entry("36", "Telangana"), Map.entry("37", "Andhra Pradesh"), Map.entry("38", "Ladakh"));

    public record Setting(String key, String value, String updatedBy, Instant updatedAt) {}
    public record SettingEvent(String key, String previous, String value, String reason, String staffEmail, Instant createdAt) {}

    public List<Setting> all() {
        return db.query("select key, value, updated_by, updated_at from palace.palace_setting order by key",
            (rs, i) -> new Setting(rs.getString(1), rs.getString(2), rs.getString(3), rs.getTimestamp(4).toInstant()));
    }

    public List<SettingEvent> events() {
        return db.query("""
            select key, previous, value, reason, coalesce((select s.full_name from palace.staff s where s.email = e.staff_email), e.staff_email), created_at
            from palace.palace_setting_event e order by id desc limit 100""",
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
        // The GSTIN must belong to the seller's state and contain the PAN, or every invoice prints a mismatch.
        boolean sellerTaxChanged = changes.keySet().stream().anyMatch(k -> k.equals("seller.gstin") || k.equals("seller.state") || k.equals("seller.pan"));
        String gstin = next.getOrDefault("seller.gstin", ""), state = next.getOrDefault("seller.state", ""), pan = next.getOrDefault("seller.pan", "");
        if (sellerTaxChanged && !gstin.isEmpty() && !state.isEmpty() && !state.equals(GST_STATE_CODES.get(gstin.substring(0, 2)))) {
            String registered = GST_STATE_CODES.get(gstin.substring(0, 2));
            throw bad("This GSTIN starts with " + gstin.substring(0, 2) + (registered == null ? ", which isn't a state code" : ", which is " + registered)
                + ", but the seller state is " + state + ". Check both.");
        }
        if (sellerTaxChanged && !gstin.isEmpty() && !pan.isEmpty() && !gstin.substring(2, 12).equals(pan)) {
            throw bad("Characters 3 to 12 of the GSTIN (" + gstin.substring(2, 12) + ") should be the PAN, but the PAN is " + pan + ". Check both.");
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
            case "delivery.free_above" -> {
                value = value.replace(",", "").replace("₹", "").strip();
                if (!value.isEmpty() && !value.matches("[1-9][0-9]{0,7}")) throw bad("Enter the free-delivery amount in whole rupees, for example 10000, or leave it blank to turn it off.");
            }
            case "store.support_phone", "store.whatsapp" -> {
                String digits = value.replaceAll("[\\s()-]", "");
                if (digits.startsWith("+91")) digits = digits.substring(3);
                else if (digits.startsWith("0") && digits.length() == 11) digits = digits.substring(1);
                if (!value.isEmpty() && !digits.matches("[1-9][0-9]{9}")) throw bad("Enter a 10-digit phone number, for example 9876543210 or 044 2345 6789.");
                value = value.isEmpty() ? "" : "+91" + digits;
            }
            case "store.support_email" -> {
                value = value.toLowerCase(Locale.ROOT);
                if (!value.isEmpty() && (!value.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+") || value.length() > 120)) throw bad("Enter a valid support email address.");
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
