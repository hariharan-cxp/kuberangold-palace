"use client";

import { useActionState } from "react";
import { TemporaryPasswordField } from "@/components/staff/temporary-password-field";
import { Choice, Field, FormActions, FormError, RequiredLegend, Row, Section } from "@/components/workspace/form";
import { staffAddMember } from "@/lib/staff/access-actions";
import type { StaffRole } from "@/lib/staff/types";

/** Add a staff member with a role and a temporary password, which they replace when they first sign in. */
export function AddStaffForm({ roles }: { roles: StaffRole[] }) {
  const [state, action, pending] = useActionState(staffAddMember, {});
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    <Section title="Person">
      <Row>
        <Field label="Full name" required><input name="fullName" required minLength={2} maxLength={80} autoComplete="off" /></Field>
        <Field label="Work email" required hint="They sign in with this."><input name="email" type="email" required maxLength={254} autoComplete="off" /></Field>
      </Row>
    </Section>
    <RoleChoices roles={roles} />
    <Section title="Temporary password" description="Share it privately. They must choose their own password when they first sign in.">
      <TemporaryPasswordField />
    </Section>
    <FormActions cancelHref="/staff/team" submitLabel="Add staff member" pending={pending} />
  </form>;
}

export function RoleChoices({ roles, current }: { roles: StaffRole[]; current?: string }) {
  return <Section as="fieldset" title="Role" description="The role decides which sections and actions they can use.">
    <div className="ws-choices">{roles.map((role) => <Choice key={role.id} type="radio" name="roleId" value={role.id} required defaultChecked={role.id === current}
      hint={role.admin ? "Every permission, including team and settings." : role.description || `${role.permissions.length} permissions`}>{role.name}</Choice>)}</div>
  </Section>;
}
