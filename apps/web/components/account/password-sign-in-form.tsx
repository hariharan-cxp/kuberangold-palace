"use client";

import Link from "next/link";
import { useActionState } from "react";
import { PasswordField } from "@/components/account/password-field";
import { customerPasswordSignIn } from "@/lib/account/customer-session-actions";

/** Sign in with a mobile number or email and password. */
export function PasswordSignInForm({ next, otpHref, forgotHref }: { next?: string; otpHref: string; forgotHref: string }) {
  const [state, action, pending] = useActionState(customerPasswordSignIn, {});
  return <form action={action} className="palace-editor">
    {next && <input type="hidden" name="next" value={next} />}
    <label>Mobile number or email<input name="identifier" autoComplete="username" required maxLength={254}
      defaultValue={state.identifier} autoFocus /></label>
    <PasswordField label="Password" name="password" autoComplete="current-password" />
    <Link href={forgotHref} className="palace-forgot">Forgot password?</Link>
    <button disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    {state.error && <p role="alert">{state.error}</p>}
    <p className="palace-or"><span>or</span></p>
    <Link href={otpHref} className="palace-secondary palace-otp-link">Sign in with OTP</Link>
  </form>;
}
