package com.kuberangold.palace.checkout;

import com.kuberangold.palace.customer.CustomerSessionService;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Checkout review quotes for the signed-in customer. A stale quote answers 409 with the reasons. */
@RestController
@RequestMapping("/customer-api/checkout/quotes")
class CheckoutQuoteController {
    private final CustomerSessionService sessions;
    private final CheckoutQuoteService quotes;

    CheckoutQuoteController(CustomerSessionService sessions, CheckoutQuoteService quotes) {
        this.sessions = sessions;
        this.quotes = quotes;
    }

    record QuoteRequest(UUID addressId, UUID previousQuoteId) {}

    @PostMapping
    ResponseEntity<CheckoutQuote> create(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody QuoteRequest request) {
        CheckoutQuote quote = quotes.create(sessions.signedInCustomerId(authorization), request.addressId(), request.previousQuoteId());
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(quote);
    }

    @GetMapping("/{id}")
    ResponseEntity<CheckoutQuoteService.QuoteCheck> check(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable UUID id) {
        CheckoutQuoteService.QuoteCheck check = quotes.check(sessions.signedInCustomerId(authorization), id);
        return ResponseEntity.status(check.stale() ? HttpStatus.CONFLICT : HttpStatus.OK).cacheControl(CacheControl.noStore()).body(check);
    }
}
