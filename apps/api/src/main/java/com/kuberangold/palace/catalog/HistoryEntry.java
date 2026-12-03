package com.kuberangold.palace.catalog;

import java.time.Instant;
import tools.jackson.databind.JsonNode;

/** One save in a product's or category's history: when, by whom, the note, and the record before (null when it was added) and after. */
public record HistoryEntry(Instant at, String actor, String actorName, String note, JsonNode previous, JsonNode resulting) {}
