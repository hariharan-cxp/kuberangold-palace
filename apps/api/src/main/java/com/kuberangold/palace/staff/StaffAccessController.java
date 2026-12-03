package com.kuberangold.palace.staff;

import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Staff → Roles and Staff → Team. Admin only (staff.manage). */
@RestController
@RequestMapping("/staff-api")
class StaffAccessController {
    private final StaffSessionService sessions;
    private final StaffRoleService roles;
    private final StaffTeamService team;

    StaffAccessController(StaffSessionService sessions, StaffRoleService roles, StaffTeamService team) {
        this.sessions = sessions;
        this.roles = roles;
        this.team = team;
    }

    record RoleRequest(String name, String description, List<String> permissions, String reason) {}
    record ReasonRequest(String reason) {}
    record AddStaffRequest(String email, String fullName, UUID roleId, String temporaryPassword) {}
    record RoleChangeRequest(UUID roleId) {}
    record ActiveRequest(boolean active) {}
    record PasswordResetRequest(String temporaryPassword) {}
    record RoleDetailResponse(StaffRole role, List<StaffRoleService.RoleEvent> events) {}

    private String admin(String authorization) {
        return sessions.requirePermission(authorization, StaffPermission.STAFF_MANAGE);
    }

    @GetMapping("/permissions")
    List<StaffPermission.View> permissions(@RequestHeader(value = "Authorization", required = false) String authorization) {
        admin(authorization);
        return StaffPermission.views();
    }

    @GetMapping("/roles")
    List<StaffRole> roles(@RequestHeader(value = "Authorization", required = false) String authorization) {
        admin(authorization);
        return roles.list();
    }

    @GetMapping("/roles/{id}")
    RoleDetailResponse role(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable UUID id) {
        admin(authorization);
        return new RoleDetailResponse(roles.get(id), roles.events(id));
    }

    @PostMapping("/roles")
    StaffRole createRole(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestBody RoleRequest request) {
        return roles.create(request.name(), request.description(), request.permissions(), request.reason(), admin(authorization));
    }

    @PutMapping("/roles/{id}")
    StaffRole updateRole(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable UUID id,
            @RequestBody RoleRequest request) {
        return roles.update(id, request.name(), request.description(), request.permissions(), request.reason(), admin(authorization));
    }

    @PostMapping("/roles/{id}/reset")
    StaffRole resetRole(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable UUID id,
            @RequestBody ReasonRequest request) {
        return roles.reset(id, request.reason(), admin(authorization));
    }

    @DeleteMapping("/roles/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteRole(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable UUID id,
            @RequestParam(defaultValue = "") String reason) {
        roles.delete(id, reason, admin(authorization));
    }

    @GetMapping("/team")
    List<StaffTeamMember> team(@RequestHeader(value = "Authorization", required = false) String authorization) {
        admin(authorization);
        return team.list();
    }

    @PostMapping("/team")
    StaffTeamMember addStaff(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestBody AddStaffRequest request) {
        return team.add(request.email(), request.fullName(), request.roleId(), request.temporaryPassword(), admin(authorization));
    }

    @PutMapping("/team/{reference}/role")
    StaffTeamMember changeRole(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String reference, @RequestBody RoleChangeRequest request) {
        return team.changeRole(reference, request.roleId(), admin(authorization));
    }

    @PutMapping("/team/{reference}/active")
    StaffTeamMember setActive(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String reference, @RequestBody ActiveRequest request) {
        return team.setActive(reference, request.active(), admin(authorization));
    }

    @GetMapping("/team/{reference}/events")
    List<StaffTeamMember.Event> staffEvents(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        admin(authorization);
        return team.events(reference);
    }

    record NameRequest(String fullName) {}

    @PutMapping("/team/{reference}/name")
    StaffTeamMember rename(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String reference, @RequestBody NameRequest request) {
        return team.rename(reference, request.fullName(), admin(authorization));
    }

    @PostMapping("/team/{reference}/sign-out")
    StaffTeamMember signOutEverywhere(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable String reference) {
        return team.signOutEverywhere(reference, admin(authorization));
    }

    @PostMapping("/team/{reference}/password")
    StaffTeamMember resetPassword(@RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String reference, @RequestBody PasswordResetRequest request) {
        return team.resetPassword(reference, request.temporaryPassword(), admin(authorization));
    }
}
