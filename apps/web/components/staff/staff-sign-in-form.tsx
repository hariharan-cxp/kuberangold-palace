"use client";

import { useActionState } from "react";
import { staffSignIn } from "@/lib/staff/staff-actions";

export function StaffSignInForm() {
  const [state, action, pending] = useActionState(staffSignIn, {});
  return <form action={action} className="palace-editor">
    <label>Email<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
  </form>;
}
