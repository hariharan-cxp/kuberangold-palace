package com.kuberangold.palace.shipping;

import java.util.List;

/** The outcome of adding many PIN codes at once: which were added, which were already listed (left unchanged). */
public record BulkResult(List<String> added, List<String> alreadyListed) {}
