package com.kuberangold.palace.customer;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Customer sign-in (mobile OTP or password), profile, password and sign-out. Responses are never cached. */
@RestController
@RequestMapping("/customer-api/session")
class CustomerSessionController {
    private final CustomerOtpService otp;
    private final CustomerSessionService sessions;
    private final CustomerLinkService links;
    private final CustomerProfileService profiles;

    CustomerSessionController(CustomerOtpService otp, CustomerSessionService sessions, CustomerLinkService links,
            CustomerProfileService profiles) {
        this.otp = otp;
        this.sessions = sessions;
        this.links = links;
        this.profiles = profiles;
    }

    record CodeRequest(String mobile) {}
    record CodeVerification(UUID challengeId, String code) {}
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record ChallengeResponse(UUID challengeId, int expiresInSeconds, int resendAfterSeconds, String developmentOtp) {}
    record SessionResponse(String token) {}
    record PasswordSignIn(String identifier, String password) {}
    record PasswordChange(String password) {}
    record ProfileChange(String fullName, String email) {}

    @PostMapping("/otp/request")
    ResponseEntity<ChallengeResponse> requestCode(@RequestBody CodeRequest request) {
        CustomerOtpService.IssuedCode issued = otp.requestCode(request.mobile());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new ChallengeResponse(issued.challengeId(),
            CustomerOtpService.VALID_SECONDS, CustomerOtpService.COOLDOWN_SECONDS, issued.developmentCode()));
    }

    @PostMapping("/otp/verify")
    ResponseEntity<SessionResponse> verifyCode(@RequestBody CodeVerification request) {
        CustomerOtpService.SignedIn signedIn = otp.verifyCode(request.challengeId(), request.code());
        // Runs after the session commits; an unavailable KuberanGold lookup never fails sign-in.
        links.refreshAfterSignIn(signedIn.customerId());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new SessionResponse(signedIn.token()));
    }

    /** Password sign-in with a mobile number or email. */
    @PostMapping("/password")
    ResponseEntity<SessionResponse> signInWithPassword(@RequestBody PasswordSignIn request) {
        CustomerProfileService.SignedIn signedIn = profiles.signInWithPassword(request.identifier(), request.password());
        links.refreshAfterSignIn(signedIn.customerId());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new SessionResponse(signedIn.token()));
    }

    @GetMapping
    ResponseEntity<CustomerProfileService.Profile> profile(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profiles.profile(sessions.signedInCustomerId(authorization)));
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void setPassword(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestBody PasswordChange request) {
        profiles.setPassword(authorization, request.password());
    }

    @PutMapping("/profile")
    ResponseEntity<CustomerProfileService.Profile> updateProfile(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody ProfileChange request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(profiles.updateProfile(sessions.signedInCustomerId(authorization), request.fullName(), request.email()));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void signOut(@RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.signOut(authorization);
    }
}
