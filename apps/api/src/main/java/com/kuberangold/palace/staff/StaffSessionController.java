package com.kuberangold.palace.staff;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Staff sign-in, the signed-in staff member's role and permissions, password change and sign-out. */
@RestController
@RequestMapping("/staff-api/session")
class StaffSessionController {
    private final StaffSessionService sessions;

    StaffSessionController(StaffSessionService sessions) {
        this.sessions = sessions;
    }

    record SignInRequest(String email, String password) {}
    record SessionResponse(String token) {}
    record PasswordChangeRequest(String currentPassword, String newPassword) {}

    @PostMapping
    SessionResponse signIn(@RequestBody SignInRequest request) {
        return new SessionResponse(sessions.signIn(request.email(), request.password()));
    }

    @GetMapping
    StaffMember me(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return sessions.current(authorization);
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void changePassword(@RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody PasswordChangeRequest request) {
        sessions.changePassword(authorization, request.currentPassword(), request.newPassword());
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void signOut(@RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.signOut(authorization);
    }
}
