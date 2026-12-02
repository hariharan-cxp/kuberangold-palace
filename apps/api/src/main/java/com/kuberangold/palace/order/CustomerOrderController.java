package com.kuberangold.palace.order;

import com.kuberangold.palace.customer.CustomerSessionService;
import java.util.List;
import java.util.Map;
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

/** The signed-in customer's orders. Someone else's order answers 404. An out-of-date quote answers 409 with reasons. */
@RestController
@RequestMapping("/customer-api/orders")
class CustomerOrderController {
    private final CustomerSessionService sessions;
    private final OrderService orders;
    private final com.kuberangold.palace.invoice.InvoiceService invoices;
    private final CancellationService cancellations;
    private final ReturnService returns;

    CustomerOrderController(CustomerSessionService sessions, OrderService orders, com.kuberangold.palace.invoice.InvoiceService invoices,
            CancellationService cancellations, ReturnService returns) {
        this.sessions = sessions;
        this.orders = orders;
        this.invoices = invoices;
        this.cancellations = cancellations;
        this.returns = returns;
    }

    record CancelRequest(String reason) {}

    /** D11: free cancellation until dispatch; the full amount is refunded to the original payment method. */
    @PostMapping("/{number}/cancel")
    CustomerOrder cancel(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String number,
            @RequestBody(required = false) CancelRequest request) {
        UUID customer = sessions.signedInCustomerId(authorization);
        cancellations.cancel(number, customer, request == null ? null : request.reason(), "customer");
        return orders.get(customer, number);
    }

    @PostMapping("/{number}/returns")
    ResponseEntity<ReturnService.OrderReturn> requestReturn(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String number, @RequestBody ReturnService.ReturnRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(returns.request(sessions.signedInCustomerId(authorization), number, request));
    }

    record PlaceRequest(UUID quoteId, Boolean billingSameAsShipping, UUID billingAddressId) {}

    @PostMapping
    ResponseEntity<?> place(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestBody PlaceRequest request) {
        OrderService.PlaceResult result = orders.place(sessions.signedInCustomerId(authorization), request.quoteId(),
            !Boolean.FALSE.equals(request.billingSameAsShipping()), request.billingAddressId());
        if (result.order() == null) {
            return ResponseEntity.status(HttpStatus.CONFLICT).cacheControl(CacheControl.noStore())
                .body(Map.of("detail", "Your total changed. Review it before placing the order.", "stale", true, "reasons", result.staleReasons()));
        }
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(result.order());
    }

    @GetMapping
    List<OrderSummary> list(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return orders.list(sessions.signedInCustomerId(authorization));
    }

    @GetMapping("/{number}/invoice")
    com.kuberangold.palace.invoice.InvoiceService.InvoiceView invoice(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String number) {
        return invoices.forOrder(orders.ownedOrderId(sessions.signedInCustomerId(authorization), number))
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(HttpStatus.NOT_FOUND, "No invoice yet."));
    }

    @GetMapping("/{number}")
    CustomerOrder get(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String number) {
        return orders.get(sessions.signedInCustomerId(authorization), number);
    }
}
