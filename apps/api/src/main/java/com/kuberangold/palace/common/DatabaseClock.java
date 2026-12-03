package com.kuberangold.palace.common;

import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * The current time as the database sees it. Palace stores and compares timestamps in PostgreSQL (now(), expires_at,
 * reserved_until, locked_until...), so every "has it expired?" or "what is today?" check in Java uses the same clock.
 * If the app's clock and the database's drift apart (Docker's VM clock often lags after a Mac sleeps), comparisons stay
 * consistent instead of making fresh records look expired. Each call is one small query; call once per request.
 */
public final class DatabaseClock {
    private DatabaseClock() {}

    public static Instant now(JdbcTemplate db) {
        return db.queryForObject("select now()", java.sql.Timestamp.class).toInstant();
    }

    /** Today's date in India (Asia/Kolkata), on the database clock. */
    public static LocalDate today(JdbcTemplate db) {
        return db.queryForObject("select (now() at time zone 'Asia/Kolkata')::date", LocalDate.class);
    }

    /** This month in India, on the database clock. */
    public static YearMonth thisMonth(JdbcTemplate db) {
        return YearMonth.from(today(db));
    }
}
