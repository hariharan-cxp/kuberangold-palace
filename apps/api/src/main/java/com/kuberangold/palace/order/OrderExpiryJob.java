package com.kuberangold.palace.order;

import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/** Releases the stock of unpaid orders whose hold has ended. Each order expires in its own transaction. */
@Configuration
@EnableScheduling
class OrderExpiryJob {
    private static final Logger log = LoggerFactory.getLogger(OrderExpiryJob.class);
    private final OrderService orders;

    OrderExpiryJob(OrderService orders) {
        this.orders = orders;
    }

    @Scheduled(fixedDelayString = "${palace.orders.expiry-check-ms:30000}", initialDelay = 10000)
    void expireDueOrders() {
        for (UUID id : orders.dueForExpiry(100)) {
            try {
                orders.expireIfDue(id);
            } catch (RuntimeException exception) {
                log.warn("Could not expire order {}", id, exception);
            }
        }
    }
}
