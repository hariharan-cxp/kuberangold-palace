package com.kuberangold.palace.customer;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** My Palace summary for the signed-in customer. */
@RestController
@RequestMapping("/customer-api/account")
class CustomerAccountController {
    private final CustomerSessionService sessions;
    private final CustomerAccountService accounts;

    CustomerAccountController(CustomerSessionService sessions, CustomerAccountService accounts) {
        this.sessions = sessions;
        this.accounts = accounts;
    }

    @GetMapping
    ResponseEntity<CustomerAccountService.Account> account(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(accounts.account(sessions.signedInCustomerId(authorization)));
    }
}
