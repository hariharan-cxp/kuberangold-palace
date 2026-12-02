"use client";

import { useActionState } from "react";
import { staffChangePassword } from "@/lib/staff/access-actions";

export function StaffPasswordForm({ temporary }: { temporary: boolean }) {
  const [state, action, pending] = useActionState(staffChangePassword, {});
  return <form action={action} className="palace-editor">
    <label>{temporary ? "Temporary password" : "Current password"}
      <input name="currentPassword" type="password" autoComplete="current-password" required maxLength={72} /></label>
    <label>New password<input name="newPassword" type="password" autoComplete="new-password" required minLength={14} maxLength={72} />
      <small>At least 14 characters.</small></label>
    <label>Confirm new password<input name="confirm" type="password" autoComplete="new-password" required minLength={14} maxLength={72} /></label>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : "Change password"}</button>
  </form>;
}
