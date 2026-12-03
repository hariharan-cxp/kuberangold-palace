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
    private final com.kuberangold.palace.settings.PalaceSettingsService settings;

    PublicDeliveryController(DeliveryService delivery, com.kuberangold.palace.settings.PalaceSettingsService settings) {
        this.delivery = delivery;
        this.settings = settings;
    }

    /** Free-delivery amount and customer contact details for the storefront. Blank settings come back as null. */
    @GetMapping("/catalog/store-info")
    ResponseEntity<com.kuberangold.palace.settings.PalaceSettingsService.StoreInfo> storeInfo() {
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofSeconds(60))).body(settings.storeInfo());
    }

    @GetMapping("/catalog/delivery/{pin}")
    ResponseEntity<DeliveryCheck> check(@PathVariable String pin) {
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofSeconds(30))).body(delivery.check(pin));
    }
}
