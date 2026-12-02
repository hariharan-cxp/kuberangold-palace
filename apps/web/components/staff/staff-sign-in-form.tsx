"use client";

import { useActionState } from "react";
import { PasswordInput } from "@/components/staff/password-input";
import { Field, FormError } from "@/components/workspace/form";
import { staffSignIn } from "@/lib/staff/staff-actions";

export function StaffSignInForm() {
  const [state, action, pending] = useActionState(staffSignIn, {});
  return <form action={action}>
    <FormError error={state.error} />
    <Field label="Work email"><input name="email" type="email" autoComplete="username" maxLength={254} required autoFocus /></Field>
    <Field label="Password"><PasswordInput name="password" autoComplete="current-password" required /></Field>
    <button className="ws-btn ws-btn--primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
  </form>;
}
