package com.kuberangold.palace.settings;

import com.kuberangold.palace.staff.StaffPermission;
import com.kuberangold.palace.staff.StaffSessionService;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Staff → Settings. Admin only (settings.manage). */
@RestController
@RequestMapping("/staff-api/settings")
class StaffSettingsController {
    private final PalaceSettingsService settings;
    private final StaffSessionService staff;

    StaffSettingsController(PalaceSettingsService settings, StaffSessionService staff) {
        this.settings = settings;
        this.staff = staff;
    }

    record SettingsRequest(Map<String, String> values, String reason) {}
    record SettingsResponse(List<PalaceSettingsService.Setting> settings, List<PalaceSettingsService.SettingEvent> events) {}

    @GetMapping
    SettingsResponse get(@RequestHeader(value = "Authorization", required = false) String authorization) {
        staff.requirePermission(authorization, StaffPermission.SETTINGS_MANAGE);
        return new SettingsResponse(settings.all(), settings.events());
    }

    @PutMapping
    SettingsResponse update(@RequestHeader(value = "Authorization", required = false) String authorization, @RequestBody SettingsRequest request) {
        String actor = staff.requirePermission(authorization, StaffPermission.SETTINGS_MANAGE);
        settings.update(request.values(), request.reason(), actor);
        return new SettingsResponse(settings.all(), settings.events());
    }
}
