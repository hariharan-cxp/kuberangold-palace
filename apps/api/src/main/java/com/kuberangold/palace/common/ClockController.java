package com.kuberangold.palace.common;

import java.time.Instant;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The database's current time, so the website judges "has the reservation ended?" or "how long has this waited?" on the
 * same clock that wrote those timestamps (see {@link DatabaseClock}). Public: it reveals nothing but the time.
 */
@RestController
class ClockController {
    private final JdbcTemplate db;

    ClockController(JdbcTemplate db) {
        this.db = db;
    }

    @GetMapping("/catalog/clock")
    ResponseEntity<Map<String, Instant>> now() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Map.of("now", DatabaseClock.now(db)));
    }
}
