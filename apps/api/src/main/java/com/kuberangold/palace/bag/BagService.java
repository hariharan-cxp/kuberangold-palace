package com.kuberangold.palace.bag;

import com.kuberangold.palace.common.TokenHashing;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Guest and customer bags. A bag holds SKUs, never more than the stock or {@value #MAX_PER_LINE} per
 * line. Lines are always repriced from the current catalog; the price at the time of adding is kept
 * only to tell the shopper about changes. Guest bags merge into the customer bag on sign-in (D6).
 */
@Service
public class BagService {
    public static final int MAX_PER_LINE = 5;
    private final JdbcTemplate db;
    private final SecureRandom random = new SecureRandom();

    BagService(JdbcTemplate db) {
        this.db = db;
    }

    /** Either a signed-in customer or a guest token hash, never both. */
    public record BagOwner(UUID customerId, String guestTokenHash) {
        static BagOwner customer(UUID id) {
            return new BagOwner(id, null);
        }

        static BagOwner guest(String rawToken) {
            return new BagOwner(null, rawToken == null ? null : TokenHashing.sha256Hex(rawToken));
        }
    }

    /** A line as checkout needs it, read without changing the bag. */
    public record CheckoutLine(String sku, String productSlug, String name, String size, BigDecimal unitPrice, int quantity,
            int stock, boolean published) {}

    @Transactional
    public BagView view(BagOwner owner) {
        UUID bagId = findBag(owner);
        return bagId == null ? empty(null) : render(bagId, null);
    }

    @Transactional
    public BagView setQuantity(BagOwner owner, String sku, int quantity, boolean add) {
        var variant = db.query("""
            select v.stock, v.price, p.status from palace.variant v join palace.product p on p.slug = v.product_slug where v.sku = ?
            """, (rs, i) -> new Object[] {rs.getInt(1), rs.getBigDecimal(2), rs.getString(3)}, sku).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "This item is not available."));
        int stock = (int) variant[0];
        if (!"published".equals(variant[2])) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "This item is not available.");
        if (stock < 1) throw new ResponseStatusException(HttpStatus.CONFLICT, "This item is out of stock.");
        int max = Math.min(stock, MAX_PER_LINE);
        if (quantity < 1 || (!add && quantity > max)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a quantity from 1 to " + max + ".");
        }
        String newToken = null;
        UUID bagId = findBag(owner);
        if (bagId == null) {
            bagId = UUID.randomUUID();
            if (owner.customerId() != null) {
                db.update("insert into palace.bag (id, customer_id) values (?, ?) on conflict (customer_id) do nothing", bagId, owner.customerId());
                bagId = findBag(owner);
            } else {
                newToken = newGuestToken();
                db.update("insert into palace.bag (id, guest_token_hash) values (?, ?)", bagId, TokenHashing.sha256Hex(newToken));
            }
        }
        db.update("""
            insert into palace.bag_line (bag_id, sku, quantity, added_unit_price) values (?, ?, ?, ?)
            on conflict (bag_id, sku) do update set quantity = least(?, case when ? then palace.bag_line.quantity + excluded.quantity
                else excluded.quantity end)
            """, bagId, sku, Math.min(quantity, max), variant[1], max, add);
        db.update("update palace.bag set updated_at = now() where id = ?", bagId);
        return render(bagId, newToken);
    }

    @Transactional
    public BagView remove(BagOwner owner, String sku) {
        UUID bagId = findBag(owner);
        if (bagId == null) return empty(null);
        db.update("delete from palace.bag_line where bag_id = ? and sku = ?", bagId, sku);
        return render(bagId, null);
    }

    /**
     * Moves a guest bag into the customer's bag: for a SKU in both, the larger quantity wins; new SKUs
     * are added; quantities are clamped to stock and the line limit. The guest bag is then deleted.
     */
    @Transactional
    public BagView mergeGuest(String rawGuestToken, UUID customerId) {
        BagOwner customer = BagOwner.customer(customerId);
        if (rawGuestToken != null) {
            UUID guestBag = findBag(BagOwner.guest(rawGuestToken));
            if (guestBag != null) {
                db.update("insert into palace.bag (id, customer_id) values (?, ?) on conflict (customer_id) do nothing", UUID.randomUUID(), customerId);
                UUID customerBag = findBag(customer);
                db.update("""
                    insert into palace.bag_line (bag_id, sku, quantity, added_unit_price, added_at)
                    select ?, g.sku, least(g.quantity, greatest(v.stock, 1), ?), g.added_unit_price, g.added_at
                    from palace.bag_line g join palace.variant v on v.sku = g.sku where g.bag_id = ?
                    on conflict (bag_id, sku) do update set quantity = greatest(palace.bag_line.quantity, excluded.quantity)
                    """, customerBag, MAX_PER_LINE, guestBag);
                db.update("delete from palace.bag where id = ?", guestBag);
                db.update("update palace.bag set updated_at = now() where id = ?", customerBag);
            }
        }
        return view(customer);
    }

    /** Lines for a checkout quote, in a stable order, without clamping or repricing the bag. */
    public List<CheckoutLine> checkoutLines(UUID customerId) {
        return db.query("""
            select l.sku, p.slug, p.details->>'name', v.details->>'size', v.price, l.quantity, v.stock, p.status = 'published'
            from palace.bag b join palace.bag_line l on l.bag_id = b.id join palace.variant v on v.sku = l.sku
            join palace.product p on p.slug = v.product_slug where b.customer_id = ? order by l.added_at, l.sku
            """, (rs, i) -> new CheckoutLine(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getBigDecimal(5),
                rs.getInt(6), rs.getInt(7), rs.getBoolean(8)), customerId);
    }

    /** Called once the customer has seen a checkout quote, so price notices stop repeating. */
    public void acknowledgePrices(UUID customerId) {
        db.update("""
            update palace.bag_line l set added_unit_price = v.price from palace.bag b, palace.variant v
            where l.bag_id = b.id and b.customer_id = ? and v.sku = l.sku and l.added_unit_price <> v.price
            """, customerId);
    }

    /** Removes guest bags that have not changed for 30 days. */
    public void removeIdleGuestBags() {
        db.update("delete from palace.bag where guest_token_hash is not null and updated_at < now() - interval '30 days'");
    }

    private UUID findBag(BagOwner owner) {
        if (owner.customerId() != null) {
            return db.queryForList("select id from palace.bag where customer_id = ?", UUID.class, owner.customerId()).stream().findFirst().orElse(null);
        }
        if (owner.guestTokenHash() == null) return null;
        return db.queryForList("select id from palace.bag where guest_token_hash = ?", UUID.class, owner.guestTokenHash()).stream().findFirst().orElse(null);
    }

    private BagView render(UUID bagId, String newToken) {
        record Row(String sku, String slug, String name, String size, String image, String alt, BigDecimal price,
                BigDecimal added, int quantity, int stock, boolean published) {}
        List<Row> rows = db.query("""
            select l.sku, p.slug, p.details->>'name', v.details->>'size', p.details->'media'->0->>'url', p.details->'media'->0->>'alt',
                v.price, l.added_unit_price, l.quantity, v.stock, p.status = 'published'
            from palace.bag_line l join palace.variant v on v.sku = l.sku join palace.product p on p.slug = v.product_slug
            where l.bag_id = ? order by l.added_at, l.sku
            """, (rs, i) -> new Row(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5), rs.getString(6),
                rs.getBigDecimal(7), rs.getBigDecimal(8), rs.getInt(9), rs.getInt(10), rs.getBoolean(11)), bagId);
        List<BagLine> lines = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        int count = 0;
        for (Row row : rows) {
            int max = Math.min(row.stock(), MAX_PER_LINE);
            int quantity = row.quantity();
            String status;
            if (!row.published()) status = "unavailable";
            else if (row.stock() < 1) status = "out_of_stock";
            else if (quantity > max) {
                quantity = max;
                db.update("update palace.bag_line set quantity = ? where bag_id = ? and sku = ?", quantity, bagId, row.sku());
                status = "quantity_reduced";
            } else if (row.price().compareTo(row.added()) != 0) status = "price_changed";
            else status = "ok";
            BigDecimal lineTotal = row.price().multiply(BigDecimal.valueOf(quantity));
            BagLine line = new BagLine(row.sku(), row.slug(), row.name(), row.size(), row.image(), row.alt(), row.price().toPlainString(),
                row.added().toPlainString(), quantity, Math.max(max, 0), lineTotal.toPlainString(), status);
            if (line.purchasable()) total = total.add(lineTotal);
            count += quantity;
            lines.add(line);
        }
        boolean ready = !lines.isEmpty() && lines.stream().allMatch(BagLine::purchasable);
        return new BagView(lines, count, total.setScale(2).toPlainString(), ready, newToken);
    }

    private BagView empty(String token) {
        return new BagView(List.of(), 0, "0.00", false, token);
    }

    private String newGuestToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }
}
