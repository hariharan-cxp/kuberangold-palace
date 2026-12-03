package com.kuberangold.palace.vendor;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Vendors are deactivated, never deleted, so stock receipts always keep their source.
 * Edits carry the version they started from, so two staff can't overwrite each other.
 */
@Service
public class VendorService {
    private static final String GSTIN = "[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]";
    private static final String SELECT = """
        select v.id, v.reference, v.name, v.gstin, v.contact_person, v.phone, v.email, v.city, v.notes, v.active, v.version,
            (select count(*) from palace.stock_receipt r where r.vendor_id = v.id),
            coalesce((select s.full_name from palace.staff s where s.email = v.updated_by), v.updated_by), v.updated_at
        from palace.vendor v
        """;
    private final JdbcTemplate db;

    VendorService(JdbcTemplate db) {
        this.db = db;
    }

    public record VendorDetails(String name, String gstin, String contactPerson, String phone, String email, String city, String notes) {}
    public record VendorEvent(String type, String staffEmail, java.time.Instant createdAt) {}

    public List<Vendor> list(String query, String status) {
        StringBuilder sql = new StringBuilder(SELECT).append(" where true");
        List<Object> args = new ArrayList<>();
        if ("active".equals(status)) sql.append(" and v.active");
        if ("inactive".equals(status)) sql.append(" and not v.active");
        String text = query == null ? "" : query.strip();
        if (!text.isEmpty()) {
            sql.append(" and (v.name ilike ? or v.reference ilike ? or v.gstin ilike ? or v.city ilike ?)");
            String like = "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
            for (int i = 0; i < 4; i++) args.add(like);
        }
        sql.append(" order by v.active desc, lower(v.name)");
        return db.query(sql.toString(), VendorService::map, args.toArray());
    }

    public Vendor get(String reference) {
        return db.query(SELECT + " where upper(v.reference) = upper(?)", VendorService::map, reference).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vendor not found."));
    }

    public List<VendorEvent> events(String reference) {
        return db.query("""
            select e.type, coalesce((select s.full_name from palace.staff s where s.email = e.staff_email), e.staff_email), e.created_at from palace.vendor_event e join palace.vendor v on v.id = e.vendor_id
            where upper(v.reference) = upper(?) order by e.id desc limit 50
            """, (rs, i) -> new VendorEvent(rs.getString(1), rs.getString(2), rs.getTimestamp(3).toInstant()), reference);
    }

    @Transactional
    public Vendor create(VendorDetails details, String actor) {
        VendorDetails clean = clean(details);
        UUID id;
        try {
            id = db.queryForObject("""
                insert into palace.vendor (name, gstin, contact_person, phone, email, city, notes, created_by, updated_by)
                values (?, ?, ?, ?, ?, ?, ?, ?, ?) returning id
                """, UUID.class, clean.name(), clean.gstin(), clean.contactPerson(), clean.phone(), clean.email(), clean.city(),
                clean.notes(), actor, actor);
        } catch (DuplicateKeyException exception) {
            throw duplicate();
        }
        event(id, "created", actor);
        return byId(id);
    }

    @Transactional
    public Vendor update(String reference, int version, VendorDetails details, String actor) {
        Vendor vendor = get(reference);
        VendorDetails clean = clean(details);
        int changed;
        try {
            changed = db.update("""
                update palace.vendor set name = ?, gstin = ?, contact_person = ?, phone = ?, email = ?, city = ?, notes = ?,
                    version = version + 1, updated_by = ?, updated_at = now()
                where id = ? and version = ?
                """, clean.name(), clean.gstin(), clean.contactPerson(), clean.phone(), clean.email(), clean.city(), clean.notes(),
                actor, vendor.id(), version);
        } catch (DuplicateKeyException exception) {
            throw duplicate();
        }
        if (changed == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "This vendor changed. Reload it before saving.");
        event(vendor.id(), "updated", actor);
        return byId(vendor.id());
    }

    @Transactional
    public Vendor setActive(String reference, boolean active, String actor) {
        Vendor vendor = get(reference);
        if (vendor.active() == active) return vendor;
        db.update("update palace.vendor set active = ?, version = version + 1, updated_by = ?, updated_at = now() where id = ?",
            active, actor, vendor.id());
        event(vendor.id(), active ? "reactivated" : "deactivated", actor);
        return byId(vendor.id());
    }

    private Vendor byId(UUID id) {
        return db.query(SELECT + " where v.id = ?", VendorService::map, id).getFirst();
    }

    private void event(UUID id, String type, String actor) {
        db.update("""
            insert into palace.vendor_event (vendor_id, type, snapshot, staff_email)
            select id, ?, to_jsonb(v) - 'version', ? from palace.vendor v where id = ?
            """, type, actor, id);
    }

    private static VendorDetails clean(VendorDetails details) {
        if (details == null) throw bad("Enter the vendor's details.");
        String name = text(details.name(), 80);
        if (name == null || name.length() < 2) throw bad("Enter the vendor's name.");
        String gstin = text(details.gstin(), 15);
        if (gstin != null) {
            gstin = gstin.toUpperCase(Locale.ROOT);
            if (!gstin.matches(GSTIN)) throw bad("Enter a valid 15-character GSTIN, or leave it blank.");
        }
        String phone = text(details.phone(), 20);
        if (phone != null && !phone.matches("\\+?[0-9][0-9 -]{6,18}")) throw bad("Enter a valid phone number, or leave it blank.");
        String email = text(details.email(), 254);
        if (email != null && !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) throw bad("Enter a valid email address, or leave it blank.");
        String notes = details.notes() == null ? "" : details.notes().strip();
        if (notes.length() > 500) throw bad("Keep notes under 500 characters.");
        return new VendorDetails(name, gstin, text(details.contactPerson(), 80), phone,
            email == null ? null : email.toLowerCase(Locale.ROOT), text(details.city(), 60), notes);
    }

    private static String text(String value, int max) {
        if (value == null || value.isBlank()) return null;
        String text = value.strip().replaceAll("\\s+", " ");
        if (text.length() > max) throw bad("Keep each field under " + max + " characters.");
        return text;
    }

    private static ResponseStatusException duplicate() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "A vendor with this name or GSTIN already exists.");
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static Vendor map(ResultSet rs, int row) throws SQLException {
        return new Vendor(rs.getObject(1, UUID.class), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
            rs.getString(6), rs.getString(7), rs.getString(8), rs.getString(9), rs.getBoolean(10), rs.getInt(11), rs.getInt(12),
            rs.getString(13), rs.getTimestamp(14).toInstant());
    }
}
