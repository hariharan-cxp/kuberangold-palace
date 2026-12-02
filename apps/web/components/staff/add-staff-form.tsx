"use client";

import { useActionState } from "react";
import { TemporaryPasswordField } from "@/components/staff/temporary-password-field";
import { staffAddMember } from "@/lib/staff/access-actions";
import type { StaffRole } from "@/lib/staff/types";

export function AddStaffForm({ roles }: { roles: StaffRole[] }) {
  const [state, action, pending] = useActionState(staffAddMember, {});
  return <form action={action} className="palace-editor">
    <div className="palace-fields">
      <label>Name<input name="fullName" required minLength={2} maxLength={80} autoComplete="off" /></label>
      <label>Email<input name="email" type="email" required maxLength={254} autoComplete="off" /></label>
      <label>Role<select name="roleId" required defaultValue="">
        <option value="" disabled>Choose a role</option>
        {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
      </select></label>
    </div>
    <TemporaryPasswordField />
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Adding…" : "Add staff member"}</button>
  </form>;
}
