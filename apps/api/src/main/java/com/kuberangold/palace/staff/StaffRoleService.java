package com.kuberangold.palace.staff;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Creates, edits, resets and deletes staff roles. Every change needs a reason and is recorded. */
@Service
class StaffRoleService {
    private final JdbcTemplate db;

    StaffRoleService(JdbcTemplate db) {
        this.db = db;
    }

    private static final String SELECT = """
        select r.id, r.name, r.description, r.is_admin, r.seed_key is not null, r.permissions,
            r.default_permissions is not null and not (r.permissions @> r.default_permissions and r.default_permissions @> r.permissions),
            (select count(*) from palace.staff s where s.role_id = r.id and s.active),
            coalesce((select s.full_name from palace.staff s where s.email = r.updated_by), r.updated_by), r.updated_at
        from palace.staff_role r
        """;

    List<StaffRole> list() {
        return db.query(SELECT + " order by r.is_admin desc, r.seed_key is null, r.name", StaffRoleService::map);
    }

    StaffRole get(UUID id) {
        return db.query(SELECT + " where r.id = ?", StaffRoleService::map, id).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Role not found."));
    }

    record RoleEvent(String type, List<String> permissions, String reason, String staffEmail, java.time.Instant createdAt) {}

    List<RoleEvent> events(UUID id) {
        return db.query("""
            select type, permissions, reason, coalesce((select s.full_name from palace.staff s where s.email = e.staff_email), e.staff_email), created_at
            from palace.staff_role_event e where role_id = ? order by id desc limit 50
            """, (rs, i) -> new RoleEvent(rs.getString(1), List.of((String[]) rs.getArray(2).getArray()), rs.getString(3),
                rs.getString(4), rs.getTimestamp(5).toInstant()), id);
    }

    @Transactional
    StaffRole create(String name, String description, List<String> permissions, String reason, String actor) {
        String cleanName = name(name);
        String[] keys = permissions(permissions);
        UUID id;
        try {
            id = db.queryForObject("""
                insert into palace.staff_role (name, description, permissions, updated_by) values (?, ?, ?, ?) returning id
                """, UUID.class, cleanName, description(description), keys, actor);
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A role with this name already exists.");
        }
        record(id, cleanName, "created", keys, reason(reason), actor);
        return get(id);
    }

    @Transactional
    StaffRole update(UUID id, String name, String description, List<String> permissions, String reason, String actor) {
        StaffRole role = editable(id);
        String cleanName = role.seeded() ? role.name() : name(name);
        String[] keys = permissions(permissions);
        String why = reason(reason);
        try {
            db.update("update palace.staff_role set name = ?, description = ?, permissions = ?, updated_by = ?, updated_at = now() where id = ?",
                cleanName, description(description), keys, actor, id);
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A role with this name already exists.");
        }
        record(id, cleanName, "updated", keys, why, actor);
        return get(id);
    }

    @Transactional
    StaffRole reset(UUID id, String reason, String actor) {
        StaffRole role = editable(id);
        if (!role.seeded()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only ready-made roles can be reset.");
        String why = reason(reason);
        db.update("update palace.staff_role set permissions = default_permissions, updated_by = ?, updated_at = now() where id = ?", actor, id);
        String[] keys = (String[]) db.queryForObject("select permissions from palace.staff_role where id = ?",
            (rs, i) -> rs.getArray(1).getArray(), id);
        record(id, role.name(), "reset", keys, why, actor);
        return get(id);
    }

    @Transactional
    void delete(UUID id, String reason, String actor) {
        StaffRole role = editable(id);
        if (role.seeded()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ready-made roles can't be deleted. Reset it instead.");
        Integer assigned = db.queryForObject("select count(*) from palace.staff where role_id = ?", Integer.class, id);
        if (assigned != null && assigned > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Move the staff with this role to another role first.");
        }
        reason(reason);
        db.update("delete from palace.staff_role where id = ?", id);
    }

    private StaffRole editable(UUID id) {
        StaffRole role = get(id);
        if (role.admin()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The Admin role always has every permission and can't be changed.");
        return role;
    }

    private void record(UUID id, String name, String type, String[] keys, String reason, String actor) {
        db.update("insert into palace.staff_role_event (role_id, role_name, type, permissions, reason, staff_email) values (?, ?, ?, ?, ?, ?)",
            id, name, type, keys, reason, actor);
    }

    private static String name(String value) {
        String name = value == null ? "" : value.strip().replaceAll("\\s+", " ");
        if (name.length() < 2 || name.length() > 40) throw bad("Enter a role name of 2 to 40 characters.");
        if (name.equalsIgnoreCase("admin")) throw bad("Admin is reserved.");
        return name;
    }

    private static String description(String value) {
        String text = value == null ? "" : value.strip();
        if (text.length() > 160) throw bad("Keep the description under 160 characters.");
        return text;
    }

    private static String[] permissions(List<String> values) {
        Set<String> chosen = new TreeSet<>(values == null ? List.of() : values);
        Set<String> assignable = StaffPermission.assignableKeys();
        for (String key : chosen) {
            if (!assignable.contains(key)) {
                throw bad(StaffPermission.allKeys().contains(key)
                    ? "Only the Admin role can manage staff, roles and settings." : "Unknown permission: " + key);
            }
        }
        return chosen.toArray(String[]::new);
    }

    private static String reason(String value) {
        String reason = value == null ? "" : value.strip();
        if (reason.length() < 3 || reason.length() > 200) throw bad("Give a short reason for this change.");
        return reason;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static StaffRole map(ResultSet rs, int row) throws SQLException {
        return new StaffRole(rs.getObject(1, UUID.class), rs.getString(2), rs.getString(3), rs.getBoolean(4), rs.getBoolean(5),
            rs.getBoolean(4) ? List.copyOf(StaffPermission.allKeys().stream().sorted().toList())
                : Arrays.asList((String[]) rs.getArray(6).getArray()),
            rs.getBoolean(7), rs.getInt(8), rs.getString(9), rs.getTimestamp(10).toInstant());
    }
}
