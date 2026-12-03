package com.kuberangold.palace.invoice;

import com.kuberangold.palace.settings.PalaceSettingsService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Tax invoices (KP-INV), issued once when an order is dispatched. Palace prices include GST at 3% (HSN 7113),
 * so each line's taxable value is backed out of its price. The tax is CGST + SGST when the billing state is the
 * seller's state, otherwise IGST. The whole invoice is frozen as a snapshot so later edits to settings, products
 * or addresses never change an issued invoice. The format must be confirmed by the owner's accountant before launch.
 */
@Service
public class InvoiceService {
    public static final BigDecimal GST_RATE = new BigDecimal("3");
    public static final String HSN = "7113";
    /**
     * Delivery is a service, so its line shows a service code (SAC 996812, courier services) rather than the jewellery HSN.
     * It is taxed at the jewellery's rate as part of the same supply. To be confirmed by the owner's accountant.
     */
    public static final String DELIVERY_SAC = "996812";
    static final String DELIVERY = "Delivery charges";
    private final JdbcTemplate db;
    private final PalaceSettingsService settings;
    private final ObjectMapper json;

    InvoiceService(JdbcTemplate db, PalaceSettingsService settings, ObjectMapper json) {
        this.db = db;
        this.settings = settings;
        this.json = json;
    }

    public record CreditNoteView(String number, String returnReference, java.time.Instant issuedAt, JsonNode snapshot) {}
    public record InvoiceView(String number, java.time.Instant issuedAt, JsonNode snapshot, List<CreditNoteView> creditNotes) {}
    public record CreditLine(String sku, int quantity) {}

    /**
     * Issues a credit note (KP-CRN) against the order's invoice for the given items, at their invoiced prices and
     * with the invoice's tax split. includeDelivery credits the delivery charge too (a parcel returned to Palace).
     * Returns null when the order has no invoice, which happens only if it was cancelled before dispatch.
     */
    @Transactional
    public String creditNote(UUID orderId, UUID returnId, List<CreditLine> credited, boolean includeDelivery, String reason) {
        var invoice = db.query("select id, number, snapshot::text from palace.invoice where order_id = ?",
            (rs, i) -> Map.of("id", rs.getObject(1, UUID.class), "number", rs.getString(2), "snapshot", json.readTree(rs.getString(3))), orderId);
        if (invoice.isEmpty()) return null;
        JsonNode snapshot = (JsonNode) invoice.getFirst().get("snapshot");
        boolean intraState = snapshot.path("intraState").asBoolean();
        List<Map<String, Object>> lines = new ArrayList<>();
        for (CreditLine credit : credited) {
            JsonNode line = null;
            for (JsonNode candidate : snapshot.path("lines")) if (credit.sku().equals(candidate.path("sku").asString(null))) line = candidate;
            if (line == null) throw new IllegalStateException("Item " + credit.sku() + " is not on the invoice.");
            BigDecimal unit = new BigDecimal(line.path("unitPrice").asString());
            lines.add(line(line.path("description").asString(), credit.sku(), credit.quantity(), unit, unit.multiply(BigDecimal.valueOf(credit.quantity())), intraState));
        }
        if (includeDelivery) {
            for (JsonNode candidate : snapshot.path("lines")) if (candidate.path("sku").isNull() || candidate.path("sku").isMissingNode()) {
                BigDecimal fee = new BigDecimal(candidate.path("total").asString());
                lines.add(line(DELIVERY, null, 1, fee, fee, intraState));
            }
        }
        BigDecimal taxable = BigDecimal.ZERO, cgst = BigDecimal.ZERO, sgst = BigDecimal.ZERO, igst = BigDecimal.ZERO, total = BigDecimal.ZERO;
        for (var line : lines) {
            taxable = taxable.add(new BigDecimal((String) line.get("taxableValue")));
            cgst = cgst.add(new BigDecimal((String) line.get("cgst")));
            sgst = sgst.add(new BigDecimal((String) line.get("sgst")));
            igst = igst.add(new BigDecimal((String) line.get("igst")));
            total = total.add(new BigDecimal((String) line.get("total")));
        }
        Map<String, Object> note = new LinkedHashMap<>();
        note.put("invoiceNumber", invoice.getFirst().get("number"));
        note.put("orderNumber", snapshot.path("orderNumber").asString());
        note.put("reason", reason);
        note.put("seller", snapshot.path("seller"));
        note.put("billing", snapshot.path("billing"));
        note.put("placeOfSupply", snapshot.path("placeOfSupply").asString());
        note.put("intraState", intraState);
        note.put("hsn", HSN);
        note.put("gstRate", GST_RATE.toPlainString());
        note.put("lines", lines);
        note.put("totals", Map.of("taxableValue", taxable.toPlainString(), "cgst", cgst.toPlainString(), "sgst", sgst.toPlainString(),
            "igst", igst.toPlainString(), "total", total.toPlainString()));
        return db.queryForObject("insert into palace.credit_note (invoice_id, order_id, return_id, snapshot) values (?, ?, ?, ?::jsonb) returning number",
            String.class, invoice.getFirst().get("id"), orderId, returnId, json.writeValueAsString(note));
    }

    /** Issues the order's invoice inside the caller's transaction; refuses if seller details are incomplete. */
    @Transactional
    public String issue(UUID orderId) {
        var existing = db.queryForList("select number from palace.invoice where order_id = ?", String.class, orderId);
        if (!existing.isEmpty()) return existing.getFirst();
        PalaceSettingsService.SellerDetails seller = settings.sellerDetails().orElseThrow(() ->
            new ResponseStatusException(HttpStatus.CONFLICT, "Fill in the seller details in Staff → Settings before dispatching: invoices need them."));
        Map<String, Object> order = db.queryForMap("""
            select number, placed_at, item_total, delivery_fee, amount_payable, billing_address::text billing, shipping_address::text shipping
            from palace.customer_order where id = ?
            """, orderId);
        JsonNode billing = json.readTree((String) order.get("billing"));
        boolean intraState = seller.state().equals(billing.path("state").asString(""));
        List<Map<String, Object>> lines = new ArrayList<>();
        BigDecimal taxable = BigDecimal.ZERO, cgst = BigDecimal.ZERO, sgst = BigDecimal.ZERO, igst = BigDecimal.ZERO;
        var rows = db.queryForList("""
            select sku, product_name, variant_label, unit_price, quantity, line_total, huids from palace.customer_order_line where order_id = ? order by position
            """, orderId);
        for (var row : rows) {
            java.sql.Array huids = (java.sql.Array) row.get("huids");
            String[] pieces;
            try { pieces = huids == null ? new String[0] : (String[]) huids.getArray(); } catch (java.sql.SQLException e) { pieces = new String[0]; }
            Map<String, Object> line = line((String) row.get("product_name") + ", " + row.get("variant_label"), (String) row.get("sku"),
                (Integer) row.get("quantity"), (BigDecimal) row.get("unit_price"), (BigDecimal) row.get("line_total"), intraState);
            line.put("huids", List.of(pieces));
            lines.add(line);
        }
        BigDecimal fee = (BigDecimal) order.get("delivery_fee");
        if (fee.signum() > 0) lines.add(line(DELIVERY, null, 1, fee, fee, intraState));
        for (var line : lines) {
            taxable = taxable.add(new BigDecimal((String) line.get("taxableValue")));
            cgst = cgst.add(new BigDecimal((String) line.get("cgst")));
            sgst = sgst.add(new BigDecimal((String) line.get("sgst")));
            igst = igst.add(new BigDecimal((String) line.get("igst")));
        }
        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("orderNumber", order.get("number"));
        snapshot.put("orderDate", order.get("placed_at").toString());
        snapshot.put("seller", Map.of("legalName", seller.legalName(), "address", seller.address(), "state", seller.state(),
            "gstin", seller.gstin(), "pan", seller.pan()));
        snapshot.put("billing", billing);
        snapshot.put("shipping", json.readTree((String) order.get("shipping")));
        snapshot.put("placeOfSupply", billing.path("state").asString(""));
        snapshot.put("intraState", intraState);
        snapshot.put("hsn", HSN);
        snapshot.put("gstRate", GST_RATE.toPlainString());
        snapshot.put("lines", lines);
        snapshot.put("totals", Map.of("taxableValue", taxable.toPlainString(), "cgst", cgst.toPlainString(), "sgst", sgst.toPlainString(),
            "igst", igst.toPlainString(), "total", ((BigDecimal) order.get("amount_payable")).toPlainString()));
        return db.queryForObject("insert into palace.invoice (order_id, snapshot) values (?, ?::jsonb) returning number", String.class,
            orderId, json.writeValueAsString(snapshot));
    }

    public java.util.Optional<InvoiceView> forOrder(UUID orderId) {
        List<CreditNoteView> notes = db.query("""
            select c.number, r.reference, c.issued_at, c.snapshot::text from palace.credit_note c left join palace.order_return r on r.id = c.return_id
            where c.order_id = ? order by c.issued_at
            """, (rs, i) -> new CreditNoteView(rs.getString(1), rs.getString(2), rs.getTimestamp(3).toInstant(), json.readTree(rs.getString(4))), orderId);
        return db.query("select number, issued_at, snapshot::text from palace.invoice where order_id = ?",
            (rs, i) -> new InvoiceView(rs.getString(1), rs.getTimestamp(2).toInstant(), json.readTree(rs.getString(3)), notes), orderId).stream().findFirst();
    }

    /** Splits a GST-inclusive amount into its taxable value and tax. */
    static Map<String, Object> line(String description, String sku, int quantity, BigDecimal unitPrice, BigDecimal total, boolean intraState) {
        BigDecimal taxable = total.multiply(new BigDecimal("100")).divide(new BigDecimal("100").add(GST_RATE), 2, RoundingMode.HALF_UP);
        BigDecimal tax = total.subtract(taxable);
        BigDecimal half = tax.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
        Map<String, Object> line = new LinkedHashMap<>();
        line.put("description", description);
        line.put("sku", sku);
        line.put("hsn", sku == null && DELIVERY.equals(description) ? DELIVERY_SAC : HSN);
        line.put("quantity", quantity);
        line.put("unitPrice", unitPrice.toPlainString());
        line.put("total", total.toPlainString());
        line.put("taxableValue", taxable.toPlainString());
        line.put("cgst", intraState ? half.toPlainString() : "0.00");
        line.put("sgst", intraState ? tax.subtract(half).toPlainString() : "0.00");
        line.put("igst", intraState ? "0.00" : tax.toPlainString());
        return line;
    }
}
