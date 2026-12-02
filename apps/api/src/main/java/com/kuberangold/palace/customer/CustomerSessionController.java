package com.kuberangold.palace.customer;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Customer mobile OTP sign-in, profile lookup and sign-out. Responses are never cached. */
@RestController
@RequestMapping("/customer-api/session")
class CustomerSessionController {
    private final CustomerOtpService otp;
    private final CustomerSessionService sessions;

    CustomerSessionController(CustomerOtpService otp, CustomerSessionService sessions) {
        this.otp = otp;
        this.sessions = sessions;
    }

    record CodeRequest(String mobile) {}
    record CodeVerification(UUID challengeId, String code) {}
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record ChallengeResponse(UUID challengeId, int expiresInSeconds, int resendAfterSeconds, String developmentOtp) {}
    record SessionResponse(String token) {}
    record ProfileResponse(String mobile) {}

    @PostMapping("/otp/request")
    ResponseEntity<ChallengeResponse> requestCode(@RequestBody CodeRequest request) {
        CustomerOtpService.IssuedCode issued = otp.requestCode(request.mobile());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new ChallengeResponse(issued.challengeId(),
            CustomerOtpService.VALID_SECONDS, CustomerOtpService.COOLDOWN_SECONDS, issued.developmentCode()));
    }

    @PostMapping("/otp/verify")
    ResponseEntity<SessionResponse> verifyCode(@RequestBody CodeVerification request) {
        String token = otp.verifyCode(request.challengeId(), request.code());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new SessionResponse(token));
    }

    @GetMapping
    ResponseEntity<ProfileResponse> profile(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new ProfileResponse(sessions.signedInMobile(authorization)));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void signOut(@RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.signOut(authorization);
    }
}
