package com.kuberangold.palace.staff;

import java.time.Instant;
import java.util.UUID;

/** A staff account as Admin sees it in Staff → Team. */
public record StaffTeamMember(String reference, String email, String fullName, UUID roleId, String roleName, boolean admin,
        boolean active, boolean mustChangePassword, String createdBy, Instant createdAt) {}
