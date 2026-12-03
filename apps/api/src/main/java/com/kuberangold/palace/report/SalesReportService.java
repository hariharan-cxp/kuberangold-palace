package com.kuberangold.palace.report;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Staff → Sales report for a period of India dates (both included). A sale is an order placed in the period that was paid:
 * still paid, or cancelled after payment. Refunds count when they were paid out in the period, whichever order they belong to.
 */
@Service
public class SalesReportService {
    /** Orders placed in [from, to] (India time) that were paid. ? = from, ? = to + 1 day. */
    // Starts with a space: text blocks drop the trailing space of the "where " it is appended to.
    private static final String SOLD = " " + """
        o.status in ('paid', 'cancelled') and o.placed_at >= ?::date::timestamp at time zone 'Asia/Kolkata'
        and o.placed_at < ?::date::timestamp at time zone 'Asia/Kolkata'""";
    private final JdbcTemplate db;

    SalesReportService(JdbcTemplate db) {
        this.db = db;
    }

    public record Totals(long orders, String sales, String averageOrder, long cancelledOrders, String cancelled, String refunds, String net,
            String deliveryFees, String tax, long units) {}
    public record Day(LocalDate day, long orders, String sales) {}
    public record Share(String name, long count, String amount) {}
    public record Report(LocalDate from, LocalDate to, Totals totals, List<Day> days, List<Share> categories, List<Share> methods, List<Share> products) {}

    public Report report(LocalDate from, LocalDate to) {
        if (from == null || to == null || to.isBefore(from)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a start date on or before the end date.");
        if (from.plusDays(366).isBefore(to)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a period of at most a year.");
        Object[] range = {from, to.plusDays(1)};
        Totals totals = db.queryForObject("""
            select count(*), coalesce(sum(o.amount_payable), 0),
                count(*) filter (where o.status = 'cancelled'), coalesce(sum(o.amount_payable) filter (where o.status = 'cancelled'), 0),
                coalesce(sum(o.delivery_fee), 0), coalesce(sum(o.tax_total), 0),
                coalesce((select sum(l.quantity) from palace.customer_order_line l join palace.customer_order o on o.id = l.order_id where """ + SOLD + """
                ), 0),
                (select coalesce(sum(r.amount), 0) from palace.refund r where r.status = 'succeeded'
                    and r.settled_at >= ?::date::timestamp at time zone 'Asia/Kolkata' and r.settled_at < ?::date::timestamp at time zone 'Asia/Kolkata')
            from palace.customer_order o where """ + SOLD, (rs, i) -> {
                long orders = rs.getLong(1);
                BigDecimal sales = rs.getBigDecimal(2), refunds = rs.getBigDecimal(8);
                BigDecimal average = orders == 0 ? BigDecimal.ZERO : sales.divide(BigDecimal.valueOf(orders), 2, java.math.RoundingMode.HALF_UP);
                return new Totals(orders, sales.toPlainString(), average.toPlainString(), rs.getLong(3), rs.getBigDecimal(4).toPlainString(),
                    refunds.toPlainString(), sales.subtract(refunds).toPlainString(), rs.getBigDecimal(5).toPlainString(), rs.getBigDecimal(6).toPlainString(),
                    rs.getLong(7));
            }, from, to.plusDays(1), from, to.plusDays(1), from, to.plusDays(1));
        List<Day> days = db.query("""
            select d::date, count(o.id), coalesce(sum(o.amount_payable), 0)
            from generate_series(?::date, ?::date, interval '1 day') d
            left join palace.customer_order o on (o.placed_at at time zone 'Asia/Kolkata')::date = d::date and o.status in ('paid', 'cancelled')
            group by d order by d
            """, (rs, i) -> new Day(rs.getObject(1, LocalDate.class), rs.getLong(2), rs.getBigDecimal(3).toPlainString()), from, to);
        List<Share> categories = db.query("""
            select coalesce(c.name, 'No category'), sum(l.quantity), sum(l.line_total)
            from palace.customer_order_line l join palace.customer_order o on o.id = l.order_id
            left join palace.product p on p.slug = l.product_slug left join palace.category c on c.slug = p.category
            where """ + SOLD + " group by 1 order by 3 desc", this::share, range);
        List<Share> methods = db.query("""
            select p.method, count(*), sum(p.amount) from palace.payment p join palace.customer_order o on o.id = p.order_id
            where p.status = 'succeeded' and not p.needs_refund and """ + SOLD + " group by 1 order by 3 desc", this::share, range);
        List<Share> products = db.query("""
            select l.product_name, sum(l.quantity), sum(l.line_total)
            from palace.customer_order_line l join palace.customer_order o on o.id = l.order_id
            where """ + SOLD + " group by l.product_slug, l.product_name order by 3 desc, 2 desc limit 10", this::share, range);
        return new Report(from, to, totals, days, categories, methods, products);
    }

    private Share share(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        return new Share(rs.getString(1), rs.getLong(2), rs.getBigDecimal(3).toPlainString());
    }
}
