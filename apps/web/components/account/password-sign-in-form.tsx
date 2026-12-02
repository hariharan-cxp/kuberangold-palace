"use client";

import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import { identifierError } from "@/lib/account/field-rules";
import { PasswordField } from "@/components/account/password-field";
import { customerPasswordSignIn } from "@/lib/account/customer-session-actions";

/** Sign in with a mobile number or email and password; OTP sign-in and password reset sit under the button. */
export function PasswordSignInForm({ next, otpHref, forgotHref }: { next?: string; otpHref: string; forgotHref: string }) {
  const [state, action, pending] = useActionState(customerPasswordSignIn, {});
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const check = (event: FormEvent<HTMLFormElement>) => {
    const data = new FormData(event.currentTarget);
    const found = { identifier: identifierError(String(data.get("identifier") ?? "")),
      password: String(data.get("password") ?? "") ? undefined : "Enter your password." };
    setErrors(found);
    if (found.identifier || found.password) event.preventDefault();
  };
  return <form action={action} onSubmit={check} noValidate className="palace-editor">
    {next && <input type="hidden" name="next" value={next} />}
    <label>Mobile number or email
      <input name="identifier" autoComplete="username" placeholder="Enter mobile number or email" maxLength={254}
        defaultValue={state.identifier} autoFocus aria-invalid={Boolean(errors.identifier)} className={errors.identifier ? "palace-invalid" : undefined}
        onChange={() => errors.identifier && setErrors({ ...errors, identifier: undefined })} />
      {errors.identifier && <small className="palace-field-error">{errors.identifier}</small>}
    </label>
    <PasswordField label="Password" name="password" autoComplete="current-password" placeholder="Enter your password"
      error={errors.password} onEdit={() => errors.password && setErrors({ ...errors, password: undefined })} />
    {state.error && !errors.identifier && !errors.password && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    <div className="sf-auth-links">
      <Link href={otpHref}>Sign in with OTP</Link>
      <Link href={forgotHref}>Forgot password?</Link>
    </div>
  </form>;
}
