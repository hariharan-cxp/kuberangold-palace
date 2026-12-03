package com.kuberangold.palace.checkout;

import com.kuberangold.palace.bag.BagService;
import com.kuberangold.palace.common.TokenHashing;
import com.kuberangold.palace.customer.CustomerAddress;
import com.kuberangold.palace.customer.CustomerAddressService;
import com.kuberangold.palace.shipping.DeliveryCheck;
import com.kuberangold.palace.shipping.DeliveryService;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Builds checkout quotes from the customer's bag, a saved address and the delivery rule for its PIN.
 * SKU prices include tax (D11), so the tax total is zero and labelled inclusive. A quote stays valid
 * for {@value #VALID_MINUTES} minutes and only while its fingerprint matches current prices, stock,
 * address and delivery rule. Placing an order (OrderService) rechecks the quote and reserves the stock.
 */
@Service
public class CheckoutQuoteService {
    static final int VALID_MINUTES = 15;
    private static final boolean PRICES_INCLUDE_TAX = true;

    private final JdbcTemplate db;
    private final BagService bags;
    private final CustomerAddressService addresses;
    private final DeliveryService delivery;
    private final com.kuberangold.palace.settings.PalaceSettingsService settings;

    CheckoutQuoteService(JdbcTemplate db, BagService bags, CustomerAddressService addresses, DeliveryService delivery,
            com.kuberangold.palace.settings.PalaceSettingsService settings) {
        this.db = db;
        this.bags = bags;
        this.addresses = addresses;
        this.delivery = delivery;
        this.settings = settings;
    }

    /** The result of rechecking a stored quote: stale quotes carry the reasons. */
    public record QuoteCheck(CheckoutQuote quote, boolean stale, List<String> reasons) {}

    private record Priced(CustomerAddress address, List<CheckoutQuote.Line> lines, BigDecimal itemTotal, BigDecimal fee,
            String fingerprint) {}

    @Transactional
    CheckoutQuote create(UUID customerId, UUID addressId, UUID previousQuoteId) {
        if (addressId == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a delivery address.");
        Priced priced = price(customerId, addresses.owned(customerId, addressId));
        db.queryForList("select id from palace.customer where id = ? for update", UUID.class, customerId);
        int version = db.queryForObject("select coalesce(max(version), 0) + 1 from palace.checkout_quote where customer_id = ?",
            Integer.class, customerId);
        UUID id = UUID.randomUUID();
        BigDecimal tax = BigDecimal.ZERO.setScale(2);
        BigDecimal payable = priced.itemTotal().add(priced.fee()).add(PRICES_INCLUDE_TAX ? BigDecimal.ZERO : tax);
        db.update("""
            insert into palace.checkout_quote (id, customer_id, version, address_id, pin, item_total, delivery_fee, tax_total,
                amount_payable, prices_include_tax, fingerprint, expires_at)
            values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, now() + make_interval(mins => ?))
            """, id, customerId, version, addressId, priced.address().pin(), priced.itemTotal(), priced.fee(), tax, payable,
            PRICES_INCLUDE_TAX, priced.fingerprint(), VALID_MINUTES);
        int position = 0;
        for (CheckoutQuote.Line line : priced.lines()) {
            db.update("""
                insert into palace.checkout_quote_line (quote_id, position, sku, product_slug, product_name, variant_label,
                    unit_price, quantity, line_total) values (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, id, position++, line.sku(), line.productSlug(), line.name(), line.size(), new BigDecimal(line.unitPrice()),
                line.quantity(), new BigDecimal(line.lineTotal()));
        }
        bags.acknowledgePrices(customerId);
        CheckoutQuote created = load(customerId, id, List.of());
        List<String> changes = previousQuoteId == null ? List.of() : changes(findOwned(customerId, previousQuoteId), created);
        return load(customerId, id, changes);
    }

    /** Rechecks a stored quote against current data without changing anything. */
    @Transactional(readOnly = true)
    public QuoteCheck check(UUID customerId, UUID quoteId) {
        CheckoutQuote quote = findOwned(customerId, quoteId);
        if (quote == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Quote not found.");
        // Expiry is judged by the database's clock, the same clock that set expires_at, so a drifting app clock can't make a
        // fresh total look expired (or keep an old one alive).
        Boolean live = db.queryForObject("select expires_at > now() from palace.checkout_quote where id = ?", Boolean.class, quoteId);
        if (!Boolean.TRUE.equals(live)) return new QuoteCheck(quote, true, List.of("Your total expired. Review the updated total."));
        String stored = db.queryForObject("select fingerprint from palace.checkout_quote where id = ?", String.class, quoteId);
        try {
            Priced current = price(customerId, addresses.owned(customerId, quote.address().id()));
            if (!current.fingerprint().equals(stored)) return new QuoteCheck(quote, true, List.of("Prices, stock or delivery changed."));
        } catch (ResponseStatusException exception) {
            return new QuoteCheck(quote, true, List.of(exception.getReason()));
        }
        return new QuoteCheck(quote, false, List.of());
    }

    private Priced price(UUID customerId, CustomerAddress address) {
        List<BagService.CheckoutLine> bag = bags.checkoutLines(customerId);
        if (bag.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT, "Your bag is empty.");
        for (BagService.CheckoutLine line : bag) {
            if (!line.published()) throw conflict(line.name() + " is no longer available. Remove it from your bag.");
            if (line.stock() < line.quantity()) {
                throw conflict(line.stock() < 1 ? line.name() + " is out of stock. Remove it from your bag."
                    : "Only " + line.stock() + " of " + line.name() + " left. Update your bag.");
            }
        }
        DeliveryCheck check = delivery.check(address.pin());
        if (!check.serviceable()) throw conflict("We don't deliver to PIN code " + address.pin() + " yet. Choose another address.");
        BigDecimal fee = new BigDecimal(check.fee()).setScale(2);
        List<CheckoutQuote.Line> lines = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO.setScale(2);
        StringBuilder fingerprint = new StringBuilder();
        for (BagService.CheckoutLine line : bag) {
            BigDecimal unit = line.unitPrice().setScale(2);
            BigDecimal lineTotal = unit.multiply(BigDecimal.valueOf(line.quantity()));
            total = total.add(lineTotal);
            lines.add(new CheckoutQuote.Line(line.sku(), line.productSlug(), line.name(), line.size(), unit.toPlainString(),
                line.quantity(), lineTotal.toPlainString()));
            fingerprint.append(line.sku()).append('|').append(line.quantity()).append('|').append(unit.toPlainString()).append(';');
        }
        // Free delivery when the items reach the store's amount (Settings → Delivery). Blank turns it off.
        var freeAbove = settings.freeDeliveryAbove();
        if (freeAbove.isPresent() && total.compareTo(freeAbove.get()) >= 0) fee = BigDecimal.ZERO.setScale(2);
        fingerprint.append("free@").append(freeAbove.map(BigDecimal::toPlainString).orElse("off")).append('|');
        fingerprint.append(address.id()).append('|').append(address.pin()).append('|').append(fee.toPlainString()).append('|')
            .append(check.ruleVersion()).append('|').append(PRICES_INCLUDE_TAX);
        return new Priced(address, lines, total, fee, TokenHashing.sha256Hex(fingerprint.toString()));
    }

    private CheckoutQuote findOwned(UUID customerId, UUID quoteId) {
        return db.queryForList("select id from palace.checkout_quote where id = ? and customer_id = ?", UUID.class, quoteId, customerId)
            .isEmpty() ? null : load(customerId, quoteId, List.of());
    }

    private CheckoutQuote load(UUID customerId, UUID quoteId, List<String> changes) {
        List<CheckoutQuote.Line> lines = db.query("""
            select sku, product_slug, product_name, variant_label, unit_price, quantity, line_total
            from palace.checkout_quote_line where quote_id = ? order by position
            """, (rs, i) -> new CheckoutQuote.Line(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                rs.getBigDecimal(5).toPlainString(), rs.getInt(6), rs.getBigDecimal(7).toPlainString()), quoteId);
        return db.query("""
            select q.id, q.version, q.address_id, q.item_total, q.delivery_fee, q.tax_total, q.prices_include_tax, q.amount_payable,
                q.expires_at from palace.checkout_quote q where q.id = ? and q.customer_id = ?
            """, (rs, i) -> {
                UUID addressId = rs.getObject(3, UUID.class);
                CustomerAddress address = db.query("""
                    select * from palace.customer_address where id = ?
                    """, (a, j) -> new CustomerAddress(a.getObject("id", UUID.class), a.getString("full_name"), a.getString("mobile"),
                        a.getString("line1"), a.getString("line2"), a.getString("landmark"), a.getString("city"), a.getString("state"),
                        a.getString("pin"), a.getBoolean("is_default"), a.getString("address_type")), addressId).getFirst();
                return new CheckoutQuote(rs.getObject(1, UUID.class), rs.getInt(2), address, lines,
                    rs.getBigDecimal(4).toPlainString(), rs.getBigDecimal(5).toPlainString(), rs.getBigDecimal(6).toPlainString(),
                    rs.getBoolean(7), rs.getBigDecimal(8).toPlainString(), rs.getTimestamp(9).toInstant(), changes);
            }, quoteId, customerId).getFirst();
    }

    /** Customer-readable differences between the quote they saw and the new one. */
    static List<String> changes(CheckoutQuote previous, CheckoutQuote current) {
        if (previous == null) return List.of();
        List<String> changes = new ArrayList<>();
        Map<String, CheckoutQuote.Line> before = previous.lines().stream()
            .collect(Collectors.toMap(CheckoutQuote.Line::sku, line -> line, (a, b) -> a, LinkedHashMap::new));
        for (CheckoutQuote.Line line : current.lines()) {
            CheckoutQuote.Line old = before.remove(line.sku());
            String label = line.name() + (line.size() == null || line.size().isBlank() ? "" : ", size " + line.size());
            if (old == null) changes.add(label + " was added.");
            else {
                if (new BigDecimal(old.unitPrice()).compareTo(new BigDecimal(line.unitPrice())) != 0) {
                    changes.add(label + " price updated from " + rupees(old.unitPrice()) + " to " + rupees(line.unitPrice()) + ".");
                }
                if (old.quantity() != line.quantity()) {
                    changes.add(label + " quantity changed from " + old.quantity() + " to " + line.quantity() + ".");
                }
            }
        }
        before.values().forEach(line -> changes.add(line.name() + " was removed."));
        if (!previous.address().id().equals(current.address().id())) {
            changes.add("Delivery address changed to PIN code " + current.address().pin() + ".");
        } else if (new BigDecimal(previous.deliveryFee()).compareTo(new BigDecimal(current.deliveryFee())) != 0) {
            changes.add("Delivery fee for " + current.address().pin() + " changed from " + rupees(previous.deliveryFee())
                + " to " + rupees(current.deliveryFee()) + ".");
        }
        if (changes.isEmpty() && new BigDecimal(previous.amountPayable()).compareTo(new BigDecimal(current.amountPayable())) == 0) {
            return List.of();
        }
        return changes;
    }

    static String rupees(String amount) {
        NumberFormat format = NumberFormat.getNumberInstance(Locale.of("en", "IN"));
        BigDecimal value = new BigDecimal(amount);
        format.setMinimumFractionDigits(value.stripTrailingZeros().scale() > 0 ? 2 : 0);
        format.setMaximumFractionDigits(2);
        return "₹" + format.format(value);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
