package com.kuberangold.palace.stock;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * The stock ledger. variant.stock is the current count, and every change to it goes through {@link #move}, which
 * writes a stock_movement in the same transaction. Receipts add stock, adjustments correct it with a reason, and
 * orders will reserve, release and sell through the same method.
 */
@Service
public class StockService {
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final int MAX_LINES = 200;
    private final JdbcTemplate db;

    StockService(JdbcTemplate db) {
        this.db = db;
    }

    public record ReceiptLine(String sku, Integer quantity, String unitCost) {}
    public record ReceiptSummary(String reference, String vendorReference, String vendorName, String supplierReference, LocalDate receivedOn,
            int lineCount, int totalQuantity, String createdBy, java.time.Instant createdAt, String createdByName) {}

    public List<StockLevel> levels(String query) {
        return levels(query, false);
    }

    /** Stock for every SKU of a product that isn't archived; with showCost, each SKU's latest receipt unit cost. */
    public List<StockLevel> levels(String query, boolean showCost) {
        String text = query == null ? "" : query.strip();
        String like = "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return db.query("""
            select v.sku, p.slug, p.details->>'name', v.details->>'size', p.status, v.stock,
                (select max(m.created_at) from palace.stock_movement m where m.sku = v.sku),
                p.details->'media'->0->>'url', p.low_stock_at,
                (select l.unit_cost from palace.stock_receipt_line l join palace.stock_receipt r on r.id = l.receipt_id
                    where l.sku = v.sku and l.unit_cost is not null order by r.received_on desc, r.created_at desc limit 1)
            from palace.variant v join palace.product p on p.slug = v.product_slug
            where p.status <> 'archived' and (? = '' or v.sku ilike ? or p.details->>'name' ilike ? or p.slug ilike ?)
            order by v.stock = 0 and p.status = 'published' desc, p.details->>'name', v.position
            """, (rs, i) -> new StockLevel(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
                rs.getInt(6), rs.getTimestamp(7) == null ? null : rs.getTimestamp(7).toInstant(), rs.getString(8), rs.getInt(9),
                showCost && rs.getBigDecimal(10) != null ? rs.getBigDecimal(10).toPlainString() : null), text, like, like, like);
    }

    public List<StockMovement> movements(String sku) {
        requireSku(sku);
        return db.query("""
            select m.id, m.sku, m.change, m.stock_after, m.kind, m.reference, m.reason, m.actor, m.created_at, s.full_name
            from palace.stock_movement m left join palace.staff s on s.email = m.actor where m.sku = ? order by m.id desc limit 200
            """, StockService::movement, sku);
    }

    /**
     * Changes one SKU's stock and records why. Refuses a change that would take stock below zero.
     * Callers must already be inside a transaction.
     */
    @Transactional
    public StockMovement move(String sku, int change, String kind, String reference, String reason, String actor) {
        if (change == 0) throw bad("Enter a change other than zero.");
        List<Integer> after = db.queryForList(
            "update palace.variant set stock = stock + ? where sku = ? and stock + ? >= 0 returning stock", Integer.class, change, sku, change);
        if (after.isEmpty()) {
            Integer current = requireSku(sku);
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only " + current + " of " + sku + " in stock; it can't go below zero.");
        }
        Long id = db.queryForObject("""
            insert into palace.stock_movement (sku, change, stock_after, kind, reference, reason, actor) values (?, ?, ?, ?, ?, ?, ?) returning id
            """, Long.class, sku, change, after.getFirst(), kind, reference, reason, actor);
        return db.queryForObject("""
            select m.id, m.sku, m.change, m.stock_after, m.kind, m.reference, m.reason, m.actor, m.created_at, s.full_name
            from palace.stock_movement m left join palace.staff s on s.email = m.actor where m.id = ?""",
            StockService::movement, id);
    }

    /** A staff correction: counted stock, damage, loss or return to vendor. Needs a reason. */
    @Transactional
    public StockMovement adjust(String sku, Integer change, String reason, String actor) {
        if (change == null || change == 0 || Math.abs(change) > 100000) throw bad("Enter how many units to add or remove.");
        String why = reason == null ? "" : reason.strip();
        if (why.length() < 3 || why.length() > 250) throw bad("Give a reason for this adjustment.");
        return move(sku, change, "adjustment", null, why, actor);
    }

    @Transactional
    public StockReceipt receive(String vendorReference, String supplierReference, LocalDate receivedOn, String notes,
            List<ReceiptLine> lines, String actor) {
        UUID vendor = db.queryForList("select id from palace.vendor where upper(reference) = upper(?) and active", UUID.class,
            vendorReference == null ? "" : vendorReference).stream().findFirst().orElseThrow(() -> bad("Choose an active vendor."));
        String supplier = supplierReference == null ? "" : supplierReference.strip();
        if (supplier.isEmpty() || supplier.length() > 60) throw bad("Enter the vendor's invoice or delivery note number.");
        LocalDate today = com.kuberangold.palace.common.DatabaseClock.today(db);
        if (receivedOn == null || receivedOn.isAfter(today) || receivedOn.isBefore(today.minusDays(365))) {
            throw bad("Enter the date the stock arrived (today or within the last year).");
        }
        String note = notes == null ? "" : notes.strip();
        if (note.length() > 500) throw bad("Keep notes under 500 characters.");
        if (lines == null || lines.isEmpty()) throw bad("Add at least one SKU.");
        if (lines.size() > MAX_LINES) throw bad("A receipt can have at most " + MAX_LINES + " lines.");
        Set<String> seen = new HashSet<>();
        List<BigDecimal> costs = new ArrayList<>();
        for (ReceiptLine line : lines) {
            String sku = line.sku() == null ? "" : line.sku().strip();
            if (!seen.add(sku)) throw bad("List each SKU once: " + sku + ".");
            requireSku(sku);
            if (line.quantity() == null || line.quantity() < 1 || line.quantity() > 100000) throw bad("Enter a quantity of at least 1 for " + sku + ".");
            costs.add(cost(line.unitCost(), sku));
        }
        UUID id;
        String reference;
        try {
            var row = db.queryForMap("""
                insert into palace.stock_receipt (vendor_id, supplier_reference, received_on, notes, created_by)
                values (?, ?, ?, ?, ?) returning id, reference
                """, vendor, supplier, receivedOn, note, actor);
            id = (UUID) row.get("id");
            reference = (String) row.get("reference");
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A receipt for this vendor invoice is already recorded.");
        }
        for (int i = 0; i < lines.size(); i++) {
            ReceiptLine line = lines.get(i);
            String sku = line.sku().strip();
            db.update("insert into palace.stock_receipt_line (receipt_id, sku, quantity, unit_cost) values (?, ?, ?, ?)",
                id, sku, line.quantity(), costs.get(i));
            move(sku, line.quantity(), "receipt", reference, "Received from vendor", actor);
        }
        return receipt(reference, true);
    }

    public List<ReceiptSummary> receipts(String query) {
        return receipts(query, 200);
    }

    /** Receipts newest first, at most limit of them. */
    public List<ReceiptSummary> receipts(String query, int limit) {
        String text = query == null ? "" : query.strip();
        String like = "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return db.query("""
            select r.reference, v.reference, v.name, r.supplier_reference, r.received_on,
                (select count(*) from palace.stock_receipt_line l where l.receipt_id = r.id),
                (select coalesce(sum(quantity), 0) from palace.stock_receipt_line l where l.receipt_id = r.id),
                r.created_by, r.created_at, (select full_name from palace.staff s where s.email = r.created_by)
            from palace.stock_receipt r join palace.vendor v on v.id = r.vendor_id
            where ? = '' or r.reference ilike ? or r.supplier_reference ilike ? or v.name ilike ?
                or exists (select 1 from palace.stock_receipt_line l where l.receipt_id = r.id and l.sku ilike ?)
            order by r.created_at desc, r.reference desc limit ?
            """, (rs, i) -> new ReceiptSummary(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                rs.getObject(5, LocalDate.class), rs.getInt(6), rs.getInt(7), rs.getString(8), rs.getTimestamp(9).toInstant(), rs.getString(10)),
            text, like, like, like, like, limit);
    }

    public StockReceipt receipt(String reference, boolean showCost) {
        List<StockReceipt.Line> lines = db.query("""
            select l.sku, p.details->>'name', v.details->>'size', l.quantity, l.unit_cost
            from palace.stock_receipt_line l join palace.stock_receipt r on r.id = l.receipt_id
            join palace.variant v on v.sku = l.sku join palace.product p on p.slug = v.product_slug
            where upper(r.reference) = upper(?) order by p.details->>'name', l.sku
            """, (rs, i) -> new StockReceipt.Line(rs.getString(1), rs.getString(2), rs.getString(3), rs.getInt(4),
                showCost && rs.getBigDecimal(5) != null ? rs.getBigDecimal(5).toPlainString() : null), reference);
        return db.query("""
            select r.reference, v.reference, v.name, r.supplier_reference, r.received_on, r.notes,
                (select coalesce(sum(quantity), 0) from palace.stock_receipt_line l where l.receipt_id = r.id),
                (select case when count(*) filter (where unit_cost is null) = 0 then sum(quantity * unit_cost) end
                    from palace.stock_receipt_line l where l.receipt_id = r.id),
                r.created_by, r.created_at, (select full_name from palace.staff s where s.email = r.created_by)
            from palace.stock_receipt r join palace.vendor v on v.id = r.vendor_id where upper(r.reference) = upper(?)
            """, (rs, i) -> new StockReceipt(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                rs.getObject(5, LocalDate.class), rs.getString(6), rs.getInt(7),
                showCost && rs.getBigDecimal(8) != null ? rs.getBigDecimal(8).toPlainString() : null,
                rs.getString(9), rs.getTimestamp(10).toInstant(), lines, rs.getString(11)), reference).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock receipt not found."));
    }

    private Integer requireSku(String sku) {
        return db.queryForList("select stock from palace.variant where sku = ?", Integer.class, sku).stream().findFirst()
            .orElseThrow(() -> bad("Unknown SKU: " + sku + "."));
    }

    private static BigDecimal cost(String value, String sku) {
        if (value == null || value.isBlank()) return null;
        try {
            BigDecimal cost = new BigDecimal(value.strip());
            if (cost.signum() < 0 || cost.scale() > 2 || cost.compareTo(new BigDecimal("100000000")) >= 0) throw new NumberFormatException();
            return cost;
        } catch (NumberFormatException exception) {
            throw bad("Enter the cost for " + sku + " in rupees, for example 45000 or 45000.50, or leave it blank.");
        }
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static StockMovement movement(ResultSet rs, int row) throws SQLException {
        return new StockMovement(rs.getLong(1), rs.getString(2), rs.getInt(3), rs.getInt(4), rs.getString(5), rs.getString(6),
            rs.getString(7), rs.getString(8), rs.getTimestamp(9).toInstant(), rs.getString(10));
    }
}
