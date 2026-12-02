package com.kuberangold.palace.staff;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** A staff role. Admin has every permission; seeded roles can be reset to their default permissions. */
public record StaffRole(UUID id, String name, String description, boolean admin, boolean seeded, List<String> permissions,
        boolean changedFromDefault, int staffCount, String updatedBy, Instant updatedAt) {}
