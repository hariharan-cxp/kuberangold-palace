package com.kuberangold.palace.shipping;

import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** Public PIN serviceability check used by product pages and the bag. */
@RestController
class PublicDeliveryController {
    private final DeliveryService delivery;

    PublicDeliveryController(DeliveryService delivery) {
        this.delivery = delivery;
    }

    @GetMapping("/catalog/delivery/{pin}")
    ResponseEntity<DeliveryCheck> check(@PathVariable String pin) {
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofSeconds(30))).body(delivery.check(pin));
    }
}
