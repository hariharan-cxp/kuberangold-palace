"use client";

import { useActionState } from "react";
import { staffUpdateMember } from "@/lib/staff/access-actions";
import type { StaffRole, StaffTeamMember } from "@/lib/staff/types";

/** Row actions for one staff member. Admin can't change, deactivate or reset their own account here. */
export function TeamMemberActions({ member, roles, self }: { member: StaffTeamMember; roles: StaffRole[]; self: boolean }) {
  const [state, action, pending] = useActionState(staffUpdateMember, {});
  if (self) return <small>This is you</small>;
  return <div className="palace-team-actions">
    <form action={action} className="palace-inline">
      <input type="hidden" name="reference" value={member.reference} />
      <input type="hidden" name="intent" value="role" />
      <select name="roleId" defaultValue={member.roleId} aria-label={"Role for " + member.email} disabled={!member.active}>
        {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
      </select>
      <button disabled={pending || !member.active}>Change role</button>
    </form>
    <form action={action} className="palace-inline">
      <input type="hidden" name="reference" value={member.reference} />
      <button name="intent" value={member.active ? "deactivate" : "reactivate"} disabled={pending}>
        {member.active ? "Deactivate" : "Reactivate"}</button>
    </form>
    {member.active && <details>
      <summary>Reset password</summary>
      <form action={action} className="palace-inline">
        <input type="hidden" name="reference" value={member.reference} />
        <input name="temporaryPassword" required minLength={14} maxLength={72} placeholder="New temporary password" aria-label="New temporary password" autoComplete="off" />
        <button name="intent" value="password" disabled={pending}>Set</button>
      </form>
    </details>}
    {state.saved && <p role="status">{state.saved}</p>}
    {state.error && <p role="alert">{state.error}</p>}
  </div>;
}
