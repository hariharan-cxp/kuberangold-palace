"use client";

import { useActionState } from "react";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { Choice, Field, FormActions, FormError, RequiredLegend, Section } from "@/components/workspace/form";
import { staffDeleteRole, staffResetRole, staffSaveRole } from "@/lib/staff/access-actions";
import type { StaffPermissionView, StaffRole } from "@/lib/staff/types";

/** Name, description and permissions grouped by area. Admin-only permissions are shown but can't be granted. */
export function RoleForm({ role, permissions }: { role?: StaffRole; permissions: StaffPermissionView[] }) {
  const [state, action, pending] = useActionState(staffSaveRole, {});
  const groups = [...new Set(permissions.map((p) => p.group))];
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    {role && <input type="hidden" name="id" value={role.id} />}
    <Section title="Details">
      <Field label="Role name" required hint={role?.seeded ? "Ready-made roles keep their name." : undefined}>
        <input name="name" required minLength={2} maxLength={40} defaultValue={role?.name} readOnly={role?.seeded} /></Field>
      <Field label="Description" optional><input name="description" maxLength={160} defaultValue={role?.description} placeholder="What this role is for" /></Field>
    </Section>
    <Section as="fieldset" title="Permissions" description="Staff with this role get these permissions as soon as you save.">
      {groups.map((group) => <div key={group} className="ws-subsection">
        <div className="ws-subsection-head"><h3>{group}</h3></div>
        <div className="ws-choices ws-choices--grid">{permissions.filter((p) => p.group === group).map((p) =>
          <Choice key={p.key} type="checkbox" name="permission" value={p.key} disabled={p.adminOnly} defaultChecked={role?.permissions.includes(p.key)}
            hint={p.adminOnly ? "Admin only" : undefined}>{p.label}</Choice>)}</div>
      </div>)}
    </Section>
    <Section title="Reason">
      <Field label="Reason for this change" required hint="Kept in the role's history."><input name="reason" required minLength={3} maxLength={200}
        placeholder="For example: accounts team needs payment approval" /></Field>
    </Section>
    <FormActions cancelHref={role ? "/staff/roles/" + role.id : "/staff/roles"} submitLabel={role ? "Save role" : "Create role"} pending={pending} />
  </form>;
}

export function RoleResetForm({ role }: { role: StaffRole }) {
  const [state, action, pending] = useActionState(staffResetRole, {});
  return <form action={action} className="ws-inline-form">
    <FormError error={state.error} />
    <input type="hidden" name="id" value={role.id} />
    <input type="hidden" name="reason" value="Reset to default permissions" />
    <p className="ws-muted" style={{ margin: 0 }}>{role.changedFromDefault ? "Its permissions differ from the default." : "It already uses the default permissions."}</p>
    {role.changedFromDefault && <div className="ws-actions"><ConfirmSubmit variant="secondary" tone="primary" label="Reset to default" pending={pending}
      title={`Reset ${role.name}?`} confirmLabel="Reset" message={`Its ${role.staffCount} staff get the default permissions at once.`} /></div>}
  </form>;
}

export function RoleDeleteForm({ role }: { role: StaffRole }) {
  const [state, action, pending] = useActionState(staffDeleteRole, {});
  return <form action={action} className="ws-inline-form">
    <FormError error={state.error} />
    <input type="hidden" name="id" value={role.id} />
    {role.staffCount > 0 ? <p className="ws-muted" style={{ margin: 0 }}>Move its {role.staffCount} staff to another role before deleting it.</p>
      : <>
        <Field label="Reason" optional><input name="reason" maxLength={200} placeholder="No longer needed" /></Field>
        <div className="ws-actions"><ConfirmSubmit variant="danger" label="Delete role" pending={pending} title={`Delete ${role.name}?`} confirmLabel="Delete role"
          message="The role is removed and can't be restored. Its history is kept." /></div>
      </>}
  </form>;
}
