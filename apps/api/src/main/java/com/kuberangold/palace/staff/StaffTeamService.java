package com.kuberangold.palace.staff;

import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Staff accounts: add with a temporary password, change role, deactivate, reactivate and reset password.
 * There is always at least one active Admin, and nobody can deactivate or demote themselves.
 */
@Service
class StaffTeamService {
    private final JdbcTemplate db;
    private final StaffSessionService sessions;

    StaffTeamService(JdbcTemplate db, StaffSessionService sessions) {
        this.db = db;
        this.sessions = sessions;
    }

    List<StaffTeamMember> list() {
        return db.query("""
            select s.reference, s.email, s.full_name, r.id, r.name, r.is_admin, s.active, s.must_change_password, s.created_by, s.created_at,
                (select a.full_name from palace.staff a where a.email = s.created_by), s.last_signed_in_at,
                (select count(*) from palace.staff_session x where x.email = s.email and x.expires_at > now())
            from palace.staff s join palace.staff_role r on r.id = s.role_id
            order by s.active desc, r.is_admin desc, s.reference
            """, (rs, i) -> new StaffTeamMember(rs.getString(1), rs.getString(2), rs.getString(3), rs.getObject(4, UUID.class),
                rs.getString(5), rs.getBoolean(6), rs.getBoolean(7), rs.getBoolean(8), rs.getString(9), rs.getTimestamp(10).toInstant(),
                rs.getString(11), rs.getTimestamp(12) == null ? null : rs.getTimestamp(12).toInstant(), rs.getInt(13)));
    }

    /** A staff member's history, newest first: added, role changes, renames, sign-outs, deactivation and passwords. */
    List<StaffTeamMember.Event> events(String reference) {
        StaffTeamMember member = byReference(reference);
        return db.query("""
            select e.type, e.detail, e.actor, (select a.full_name from palace.staff a where a.email = e.actor), e.created_at
            from palace.staff_event e where e.staff_email = ? order by e.id desc limit 100
            """, (rs, i) -> new StaffTeamMember.Event(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                rs.getTimestamp(5).toInstant()), member.email());
    }

    /** Corrects a staff member's name. Anyone's, including your own; the old and new names are kept in their history. */
    @Transactional
    StaffTeamMember rename(String reference, String rawName, String actor) {
        StaffTeamMember member = byReference(reference);
        String name = name(rawName);
        if (name.equals(member.fullName())) return member;
        db.update("update palace.staff set full_name = ? where email = ?", name, member.email());
        event(member.email(), "renamed", (member.fullName() == null ? "No name" : member.fullName()) + " → " + name, actor);
        return find(member.email());
    }

    /**
     * Signs a staff member out on every device without deactivating them, for a lost phone or a shared computer left signed in.
     * They can sign in again with their password.
     */
    @Transactional
    StaffTeamMember signOutEverywhere(String reference, String actor) {
        StaffTeamMember member = byReference(reference);
        if (member.email().equals(actor)) throw bad("To sign yourself out, use Sign out in the sidebar.");
        int ended = db.update("delete from palace.staff_session where email = ?", member.email());
        event(member.email(), "signed_out", ended + " device" + (ended == 1 ? "" : "s"), actor);
        return find(member.email());
    }

    @Transactional
    StaffTeamMember add(String rawEmail, String rawName, UUID roleId, String temporaryPassword, String actor) {
        String email = rawEmail == null ? "" : rawEmail.strip().toLowerCase(Locale.ROOT);
        if (!email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+") || email.length() > 254) throw bad("Enter a valid email address.");
        String name = name(rawName);
        String roleName = roleName(roleId);
        String hash = sessions.hash(temporaryPassword);
        if (Boolean.TRUE.equals(db.queryForObject("select exists (select 1 from palace.staff where email = ?)", Boolean.class, email))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A staff account with this email already exists.");
        }
        int created = db.update("""
            insert into palace.staff (email, password_hash, full_name, role_id, must_change_password, created_by)
            values (?, ?, ?, ?, true, ?) on conflict (email) do nothing
            """, email, hash, name, roleId, actor);
        if (created == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "A staff account with this email already exists.");
        event(email, "created", roleName, actor);
        return find(email);
    }

    @Transactional
    StaffTeamMember changeRole(String reference, UUID roleId, String actor) {
        StaffTeamMember member = byReference(reference);
        if (member.email().equals(actor)) throw bad("You can't change your own role. Ask another Admin.");
        String roleName = roleName(roleId);
        boolean toAdmin = Boolean.TRUE.equals(db.queryForObject("select is_admin from palace.staff_role where id = ?", Boolean.class, roleId));
        if (member.admin() && !toAdmin) keepOneAdmin(member.email());
        db.update("update palace.staff set role_id = ? where email = ?", roleId, member.email());
        // Permissions are read on every request, so the change applies at once; sessions stay signed in.
        event(member.email(), "role_changed", member.roleName() + " → " + roleName, actor);
        return find(member.email());
    }

    @Transactional
    StaffTeamMember setActive(String reference, boolean active, String actor) {
        StaffTeamMember member = byReference(reference);
        if (member.email().equals(actor)) throw bad("You can't deactivate your own account.");
        if (member.active() == active) return member;
        if (!active && member.admin()) keepOneAdmin(member.email());
        db.update("update palace.staff set active = ? where email = ?", active, member.email());
        if (!active) db.update("delete from palace.staff_session where email = ?", member.email());
        event(member.email(), active ? "reactivated" : "deactivated", "", actor);
        return find(member.email());
    }

    @Transactional
    StaffTeamMember resetPassword(String reference, String temporaryPassword, String actor) {
        StaffTeamMember member = byReference(reference);
        if (member.email().equals(actor)) throw bad("Change your own password from your account menu.");
        db.update("update palace.staff set password_hash = ?, must_change_password = true where email = ?",
            sessions.hash(temporaryPassword), member.email());
        db.update("delete from palace.staff_session where email = ?", member.email());
        event(member.email(), "password_reset", "", actor);
        return find(member.email());
    }

    private void keepOneAdmin(String leaving) {
        Integer others = db.queryForObject("""
            select count(*) from palace.staff s join palace.staff_role r on r.id = s.role_id where r.is_admin and s.active and s.email <> ?
            """, Integer.class, leaving);
        if (others == null || others == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "Palace needs at least one active Admin.");
    }

    private String roleName(UUID roleId) {
        if (roleId == null) throw bad("Choose a role.");
        return db.queryForList("select name from palace.staff_role where id = ?", String.class, roleId).stream().findFirst()
            .orElseThrow(() -> bad("Choose a role."));
    }

    private StaffTeamMember byReference(String reference) {
        return list().stream().filter(m -> m.reference().equalsIgnoreCase(reference)).findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Staff member not found."));
    }

    private StaffTeamMember find(String email) {
        return list().stream().filter(m -> m.email().equals(email)).findFirst().orElseThrow();
    }

    private void event(String email, String type, String detail, String actor) {
        db.update("insert into palace.staff_event (staff_email, type, detail, actor) values (?, ?, ?, ?)", email, type, detail, actor);
    }

    private static String name(String value) {
        String name = value == null ? "" : value.strip().replaceAll("\\s+", " ");
        if (name.length() < 2 || name.length() > 80) throw bad("Enter the staff member's name.");
        return name;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
