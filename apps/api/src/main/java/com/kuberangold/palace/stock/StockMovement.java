package com.kuberangold.palace.stock;

import java.time.Instant;

/** One change to a SKU's stock. Kinds: opening, receipt, adjustment, reserve, release, sale. actorName is the staff member's name, when set. */
public record StockMovement(long id, String sku, int change, int stockAfter, String kind, String reference, String reason, String actor, Instant createdAt,
        String actorName) {}
