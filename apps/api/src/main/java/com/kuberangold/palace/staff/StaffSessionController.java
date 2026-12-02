package com.kuberangold.palace.staff;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Staff sign-in and sign-out. */
@RestController
@RequestMapping("/staff-api/session")
class StaffSessionController {
    private final StaffSessionService sessions;

    StaffSessionController(StaffSessionService sessions) {
        this.sessions = sessions;
    }

    record SignInRequest(String email, String password) {}
    record SessionResponse(String token) {}

    @PostMapping
    SessionResponse signIn(@RequestBody SignInRequest request) {
        return new SessionResponse(sessions.signIn(request.email(), request.password()));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void signOut(@RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.signOut(authorization);
    }
}
