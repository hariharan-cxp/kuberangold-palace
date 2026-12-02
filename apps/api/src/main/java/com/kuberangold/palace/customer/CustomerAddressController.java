package com.kuberangold.palace.customer;

import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Saved delivery addresses for the signed-in customer. */
@RestController
@RequestMapping("/customer-api/addresses")
class CustomerAddressController {
    private final CustomerSessionService sessions;
    private final CustomerAddressService addresses;

    CustomerAddressController(CustomerSessionService sessions, CustomerAddressService addresses) {
        this.sessions = sessions;
        this.addresses = addresses;
    }

    @GetMapping("/states")
    List<String> states() {
        return CustomerAddressValidator.STATES;
    }

    @GetMapping
    ResponseEntity<List<CustomerAddress>> list(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(addresses.list(sessions.signedInCustomerId(authorization)));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    CustomerAddress create(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestBody CustomerAddress address) {
        return addresses.create(sessions.signedInCustomerId(authorization), address);
    }

    @PutMapping("/{id}")
    CustomerAddress update(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable UUID id, @RequestBody CustomerAddress address) {
        return addresses.update(sessions.signedInCustomerId(authorization), id, address);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable UUID id) {
        addresses.remove(sessions.signedInCustomerId(authorization), id);
    }
}
