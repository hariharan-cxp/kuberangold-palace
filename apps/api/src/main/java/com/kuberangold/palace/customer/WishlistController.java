package com.kuberangold.palace.customer;

import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The signed-in customer's wishlist. Adding and removing are idempotent. */
@RestController
@RequestMapping("/customer-api/wishlist")
class WishlistController {
    private final CustomerSessionService sessions;
    private final WishlistService wishlist;

    WishlistController(CustomerSessionService sessions, WishlistService wishlist) {
        this.sessions = sessions;
        this.wishlist = wishlist;
    }

    @GetMapping
    ResponseEntity<List<WishlistService.WishlistItem>> list(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(wishlist.list(sessions.signedInCustomerId(authorization)));
    }

    @GetMapping("/slugs")
    ResponseEntity<List<String>> slugs(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(wishlist.slugs(sessions.signedInCustomerId(authorization)));
    }

    @PutMapping("/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void add(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String slug) {
        wishlist.add(sessions.signedInCustomerId(authorization), slug);
    }

    @DeleteMapping("/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String slug) {
        wishlist.remove(sessions.signedInCustomerId(authorization), slug);
    }
}
