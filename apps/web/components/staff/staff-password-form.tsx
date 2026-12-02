"use client";

import { Check, Circle } from "lucide-react";
import { useActionState, useState } from "react";
import { PasswordInput } from "@/components/staff/password-input";
import { Field, FormError } from "@/components/workspace/form";
import { staffChangePassword } from "@/lib/staff/access-actions";

/** Current (or temporary) password, then the new one twice, with the rules ticked off as they're met. */
export function StaffPasswordForm({ temporary }: { temporary: boolean }) {
  const [state, action, pending] = useActionState(staffChangePassword, {});
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const rules = [
    { ok: next.length >= 14, text: "At least 14 characters" },
    { ok: next.length > 0 && next === confirm, text: "Both new passwords match" },
  ];
  return <form action={action}>
    <FormError error={state.error} />
    <Field label={temporary ? "Temporary password" : "Current password"}>
      <PasswordInput name="currentPassword" autoComplete="current-password" required maxLength={72} autoFocus /></Field>
    <Field label="New password"><PasswordInput name="newPassword" autoComplete="new-password" required minLength={14} maxLength={72}
      value={next} onChange={(e) => setNext(e.target.value)} /></Field>
    <Field label="Confirm new password"><PasswordInput name="confirm" autoComplete="new-password" required minLength={14} maxLength={72}
      value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
    <ul className="ws-rules" aria-label="Password rules">
      {rules.map((rule) => <li key={rule.text} data-ok={rule.ok}>{rule.ok ? <Check aria-hidden /> : <Circle aria-hidden />}{rule.text}</li>)}
    </ul>
    <button className="ws-btn ws-btn--primary" disabled={pending}>{pending ? "Saving…" : temporary ? "Set password and continue" : "Change password"}</button>
  </form>;
}
