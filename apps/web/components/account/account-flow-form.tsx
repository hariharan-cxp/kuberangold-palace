"use client";

import { useActionState, useEffect, useState, type FormEvent } from "react";
import { MobileField } from "@/components/account/mobile-field";
import { emailPattern, mobileError, newPasswordError } from "@/lib/account/field-rules";
import { DevelopmentOtpToast } from "@/components/account/development-otp-toast";
import { Icon } from "@/components/ui/icon";
import { OtpInput } from "@/components/account/otp-input";
import { PasswordField } from "@/components/account/password-field";
import { customerAccountStep, type AuthFlow, type AuthStage } from "@/lib/account/customer-session-actions";

/** Heading and subtitle for each step after the first; the card supplies the first step's copy. */
function stepCopy(flow: AuthFlow, stage: AuthStage, mobile?: string): [string, string] {
  if (stage === "otp") return ["Verify OTP", `Enter the OTP sent to ${mobile ?? "your mobile number"}`];
  if (stage === "password") {
    if (flow === "signin") return ["Create password", "Set a password so you can sign in faster next time."];
    return ["Create password", "Enter your new password below."];
  }
  return ["Account setup", "Complete your Kuberangold Palace profile."];
}

/** One step at a time: mobile number, OTP, password, then name and email. Steps already done are skipped.
 * The heading changes with each step, like the card it sits in, rather than showing a step counter. */
/** mobile: the signed-in number when changing a password; it is fixed so the OTP proves this account. */
export function AccountFlowForm({ flow, next, mobile, title, intro }: { flow: AuthFlow; next?: string; mobile?: string; title: string; intro: string }) {
  const [state, action, pending] = useActionState(customerAccountStep, { flow, stage: "mobile", next, mobile });
  const [copied, setCopied] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const clear = (field: string) => () => errors[field] && setErrors({ ...errors, [field]: undefined });
  // Checks only the button that submits a step forward; Resend, Back and Skip go straight through.
  const check = (event: FormEvent<HTMLFormElement>) => {
    const intent = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    const data = new FormData(event.currentTarget);
    const get = (key: string) => String(data.get(key) ?? "").trim();
    const found: Record<string, string | undefined> = {};
    if (intent === "request") found.mobile = mobileError(get("mobile"));
    if (intent === "verify" && !/^\d{6}$/.test(get("code"))) found.code = "Enter the 6-digit OTP.";
    if (intent === "password") {
      found.password = newPasswordError(String(data.get("password") ?? ""));
      if (!found.password && data.get("password") !== data.get("confirm")) found.confirm = "Passwords don't match.";
    }
    if (intent === "profile") {
      if (get("fullName").length < 2) found.fullName = "Enter your name.";
      if (!emailPattern.test(get("email"))) found.email = "Enter a valid email ID.";
    }
    setErrors(found);
    if (Object.values(found).some(Boolean)) event.preventDefault();
  };
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!state.challengeId) return;
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [state.challengeId]);

  const remaining = state.resendAt && now ? Math.max(0, Math.ceil((state.resendAt - now) / 1000)) : 0;
  const optional = flow === "signin" && (state.stage === "password" || state.stage === "profile");
  const [heading, subtitle] = state.stage === "mobile" ? [title, intro] : stepCopy(flow, state.stage, state.mobile);

  return <>
    {state.stage === "otp" && <form action={action} className="palace-back-form">
      {next && <input type="hidden" name="next" value={next} />}
      <button className="palace-back" name="intent" value="edit" formNoValidate disabled={pending}>‹ Back</button>
    </form>}
    <h1 id="sf-auth-title" tabIndex={-1} aria-live="polite" data-stage={state.stage}>{heading}</h1>
    <p className="sf-auth-intro">{subtitle}</p>
    <form action={action} onSubmit={check} noValidate className="palace-editor" key={state.stage}>
      {next && <input type="hidden" name="next" value={next} />}
      {state.stage === "mobile" && <>
        <MobileField defaultValue={state.mobile} readOnly={Boolean(mobile)} error={errors.mobile} onEdit={clear("mobile")} />
        <p className="sf-auth-note"><Icon name="lock" size={13} /> We verify your mobile number by OTP and use it only to secure your account.</p>
        <button name="intent" value="request" disabled={pending}>{pending ? "Processing…" : "Submit"}</button>
      </>}
      {state.stage === "otp" && <>
        <OtpInput />
        {errors.code && <small className="palace-field-error">{errors.code}</small>}
        <button className="palace-secondary palace-resend" name="intent" value="resend" formNoValidate disabled={pending || remaining > 0}>
          {remaining > 0 ? "Resend OTP in " + remaining + "s" : "Resend OTP"}
        </button>
        <button name="intent" value="verify" disabled={pending}>{pending ? "Verifying…" : "Verify"}</button>
      </>}
      {state.stage === "password" && <>
        <PasswordField label="Password" name="password" autoComplete="new-password" placeholder="Enter new password" hint="8 or more characters, with at least one letter and one number."
          error={errors.password} onEdit={clear("password")} />
        <PasswordField label="Confirm password" name="confirm" autoComplete="new-password" placeholder="Confirm new password" error={errors.confirm} onEdit={clear("confirm")} />
        <button name="intent" value="password" disabled={pending}>{pending ? "Submitting…" : "Submit"}</button>
      </>}
      {state.stage === "profile" && <>
        <label>Name<input name="fullName" autoComplete="name" placeholder="Enter your name" maxLength={80} autoFocus defaultValue={state.fullName}
          aria-invalid={Boolean(errors.fullName)} className={errors.fullName ? "palace-invalid" : undefined} onChange={clear("fullName")} />
          {errors.fullName && <small className="palace-field-error">{errors.fullName}</small>}</label>
        <label>Email ID<input name="email" type="email" autoComplete="email" placeholder="Enter your email ID" maxLength={254} defaultValue={state.email}
          aria-invalid={Boolean(errors.email)} className={errors.email ? "palace-invalid" : undefined} onChange={clear("email")} />
          {errors.email && <small className="palace-field-error">{errors.email}</small>}</label>
        <label>Mobile number<input value={state.mobile ? "+91 " + state.mobile.replace(/\D/g, "").slice(-10) : ""} readOnly aria-readonly="true" /></label>
        <button name="intent" value="profile" disabled={pending}>{pending ? "Saving…" : "Complete profile"}</button>
      </>}
      {optional && <button className="palace-secondary" name="intent" value="skip" formNoValidate disabled={pending}>Skip for now</button>}
      {state.error && !Object.values(errors).some(Boolean) && <p role="alert">{state.error}</p>}
    </form>
    {state.stage === "otp" && state.challengeId && copied !== state.challengeId && state.developmentOtp && state.expiresAt &&
      <DevelopmentOtpToast key={state.challengeId} code={state.developmentOtp} expiresAt={state.expiresAt}
        onCopied={() => setCopied(state.challengeId)} />}
  </>;
}
