package com.kuberangold.palace.bag;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

/** The bag as the shopper sees it. guestToken is returned only when a new guest bag was just created. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record BagView(List<BagLine> lines, int count, String itemTotal, boolean checkoutReady, String guestToken) {}
