package com.kuberangold.palace.staff;

import java.util.Set;
import java.util.UUID;

/** The signed-in staff member, with their role's effective permissions. Admin holds every permission. */
public record StaffMember(String email, String reference, String fullName, UUID roleId, String roleName,
        boolean admin, Set<String> permissions, boolean mustChangePassword) {

    public boolean can(StaffPermission permission) {
        return admin || permissions.contains(permission.key);
    }
}
