package com.kuberangold.palace.staff;

import java.time.Instant;
import java.util.UUID;

/**
 * A staff account as Admin sees it in Staff → Team. createdByName is the adder's name when known; lastSignedInAt is null until
 * their first sign-in after it started being recorded; activeSessions counts devices signed in now.
 */
public record StaffTeamMember(String reference, String email, String fullName, UUID roleId, String roleName, boolean admin,
        boolean active, boolean mustChangePassword, String createdBy, Instant createdAt, String createdByName, Instant lastSignedInAt,
        int activeSessions) {
    /** One entry in a staff member's history. actorName is the name of who did it, when known. */
    public record Event(String type, String detail, String actor, String actorName, Instant createdAt) {}
}
