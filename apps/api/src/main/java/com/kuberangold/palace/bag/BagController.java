package com.kuberangold.palace.bag;

import com.kuberangold.palace.customer.CustomerSessionService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The shopping bag. A live customer session selects the customer bag and the guest header is then
 * ignored; otherwise X-Palace-Bag selects a guest bag. Responses are never cached.
 */
@RestController
@RequestMapping("/bag-api/bag")
class BagController {
    private static final String GUEST_HEADER = "X-Palace-Bag";
    private final CustomerSessionService sessions;
    private final BagService bags;

    BagController(CustomerSessionService sessions, BagService bags) {
        this.sessions = sessions;
        this.bags = bags;
    }

    record LineRequest(int quantity, boolean add) {}

    @GetMapping
    ResponseEntity<BagView> bag(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = GUEST_HEADER, required = false) String guest) {
        return noStore(bags.view(owner(authorization, guest)));
    }

    @PutMapping("/lines/{sku}")
    ResponseEntity<BagView> setLine(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = GUEST_HEADER, required = false) String guest, @PathVariable String sku, @RequestBody LineRequest request) {
        return noStore(bags.setQuantity(owner(authorization, guest), sku, request.quantity(), request.add()));
    }

    @DeleteMapping("/lines/{sku}")
    ResponseEntity<BagView> removeLine(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = GUEST_HEADER, required = false) String guest, @PathVariable String sku) {
        return noStore(bags.remove(owner(authorization, guest), sku));
    }

    /** Called right after sign-in with both the new session and the guest bag token. */
    @PostMapping("/merge")
    ResponseEntity<BagView> merge(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = GUEST_HEADER, required = false) String guest) {
        return noStore(bags.mergeGuest(validGuest(guest), sessions.signedInCustomerId(authorization)));
    }

    private BagService.BagOwner owner(String authorization, String guest) {
        return sessions.customerIdIfSignedIn(authorization).map(BagService.BagOwner::customer)
            .orElseGet(() -> BagService.BagOwner.guest(validGuest(guest)));
    }

    private static String validGuest(String guest) {
        return guest != null && guest.matches("[0-9a-f]{64}") ? guest : null;
    }

    private static ResponseEntity<BagView> noStore(BagView view) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(view);
    }
}
