"use client";

import { useActionState } from "react";
import { staffDeleteRole, staffResetRole, staffSaveRole } from "@/lib/staff/access-actions";
import type { StaffPermissionView, StaffRole } from "@/lib/staff/types";

/** Permission checkboxes grouped by area. Admin-only permissions are shown but can't be ticked. */
export function RoleEditor({ role, permissions }: { role?: StaffRole; permissions: StaffPermissionView[] }) {
  const [state, action, pending] = useActionState(staffSaveRole, {});
  const groups = [...new Set(permissions.map((p) => p.group))];
  return <form action={action} className="palace-editor">
    {role && <input type="hidden" name="id" value={role.id} />}
    <div className="palace-fields">
      <label>Role name<input name="name" required minLength={2} maxLength={40} defaultValue={role?.name} readOnly={role?.seeded} /></label>
      <label>Description<input name="description" maxLength={160} defaultValue={role?.description} /></label>
    </div>
    <fieldset className="palace-permissions">
      <legend>Permissions</legend>
      {groups.map((group) => <div key={group}>
        <h3>{group}</h3>
        {permissions.filter((p) => p.group === group).map((p) => <label key={p.key} className="palace-inline">
          <input type="checkbox" name="permission" value={p.key} disabled={p.adminOnly}
            defaultChecked={role?.permissions.includes(p.key)} />
          {p.label}{p.adminOnly && <small> (Admin only)</small>}
        </label>)}
      </div>)}
    </fieldset>
    <label>Reason<input name="reason" required minLength={3} maxLength={200} placeholder="For example: accounts team needs payment approval" /></label>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : role ? "Save role" : "Create role"}</button>
  </form>;
}

export function RoleResetForm({ role }: { role: StaffRole }) {
  const [state, action, pending] = useActionState(staffResetRole, {});
  return <form action={action} className="palace-inline">
    <input type="hidden" name="id" value={role.id} />
    <input type="hidden" name="reason" value="Reset to default permissions" />
    <button className="palace-secondary" disabled={pending || !role.changedFromDefault}>Reset to default</button>
    {!role.changedFromDefault && <small>Already using the default permissions.</small>}
    {state.error && <p role="alert">{state.error}</p>}
  </form>;
}

export function RoleDeleteForm({ role }: { role: StaffRole }) {
  const [state, action, pending] = useActionState(staffDeleteRole, {});
  return <form action={action} className="palace-inline">
    <input type="hidden" name="id" value={role.id} />
    <button className="palace-secondary" disabled={pending || role.staffCount > 0}>Delete role</button>
    {role.staffCount > 0 && <small>Move its {role.staffCount} staff to another role first.</small>}
    {state.error && <p role="alert">{state.error}</p>}
  </form>;
}
