"use client";

import { useActionState, useEffect, useState } from "react";
import { DevelopmentOtpToast } from "@/components/account/development-otp-toast";
import { PasswordField } from "@/components/account/password-field";
import { customerAccountStep, type AuthFlow, type AuthStage } from "@/lib/account/customer-session-actions";

const steps: Record<AuthFlow, AuthStage[]> = {
  signup: ["mobile", "otp", "password", "profile"],
  signin: ["mobile", "otp", "password", "profile"],
  reset: ["mobile", "otp", "password"],
};
const stageTitles: Record<AuthStage, string> = {
  mobile: "Mobile number", otp: "Verify OTP", password: "Create password", profile: "Your details",
};

/** One step at a time: mobile number, OTP, password, then name and email. Steps already done are skipped. */
/** mobile: the signed-in number when changing a password; it is fixed so the OTP proves this account. */
export function AccountFlowForm({ flow, next, mobile }: { flow: AuthFlow; next?: string; mobile?: string }) {
  const [state, action, pending] = useActionState(customerAccountStep, { flow, stage: "mobile", next, mobile });
  const [copied, setCopied] = useState<string>();
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!state.challengeId) return;
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [state.challengeId]);

  const remaining = state.resendAt && now ? Math.max(0, Math.ceil((state.resendAt - now) / 1000)) : 0;
  const order = steps[flow];
  const position = order.indexOf(state.stage) + 1;
  const optional = flow === "signin" && (state.stage === "password" || state.stage === "profile");
  const passwordTitle = flow === "reset" ? "New password" : "Create password";

  return <>
    {flow === "signup" || (flow === "reset" && state.stage !== "mobile") || optional
      ? <p className="palace-steps" aria-live="polite">
        {flow === "signin" ? "Complete your account" : `Step ${position} of ${order.length}`}
        <strong>{state.stage === "password" ? passwordTitle : stageTitles[state.stage]}</strong>
      </p> : null}
    <form action={action} className="palace-editor" key={state.stage}>
      {next && <input type="hidden" name="next" value={next} />}
      {state.stage === "mobile" && <>
        <label>Mobile number<input name="mobile" type="tel" autoComplete="tel" placeholder="10-digit Indian mobile number"
          maxLength={18} required defaultValue={state.mobile} readOnly={Boolean(mobile)} autoFocus={!mobile} /></label>
        <button name="intent" value="request" disabled={pending}>{pending ? "Sending OTP…" : flow === "signup" ? "Continue" : mobile ? "Send OTP" : "Get OTP"}</button>
      </>}
      {state.stage === "otp" && <>
        <p>Enter the 6-digit OTP sent to <strong>{state.mobile}</strong>.</p>
        <label>OTP<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus /></label>
        <button name="intent" value="verify" disabled={pending}>{pending ? "Verifying…" : "Verify OTP"}</button>
        <div className="palace-inline">
          <button className="palace-secondary" name="intent" value="resend" formNoValidate disabled={pending || remaining > 0}>
            {remaining > 0 ? "Resend OTP in " + remaining + "s" : "Resend OTP"}
          </button>
          {!mobile && <button className="palace-secondary" name="intent" value="edit" formNoValidate disabled={pending}>Change number</button>}
        </div>
      </>}
      {state.stage === "password" && <>
        {flow === "signin" && <p>Set a password so you can sign in faster next time.</p>}
        <PasswordField label={passwordTitle} name="password" autoComplete="new-password" hint="8 or more characters, with at least one letter and one number." />
        <PasswordField label="Confirm password" name="confirm" autoComplete="new-password" />
        <button name="intent" value="password" disabled={pending}>{pending ? "Saving…" : flow === "reset" ? "Reset password" : "Continue"}</button>
      </>}
      {state.stage === "profile" && <>
        <label>Name<input name="fullName" autoComplete="name" required minLength={2} maxLength={80} autoFocus defaultValue={state.fullName} /></label>
        <label>Email ID<input name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={state.email} /></label>
        <button name="intent" value="profile" disabled={pending}>{pending ? "Saving…" : flow === "signup" ? "Create account" : "Save and continue"}</button>
      </>}
      {optional && <button className="palace-secondary" name="intent" value="skip" formNoValidate disabled={pending}>Skip for now</button>}
      {state.error && <p role="alert">{state.error}</p>}
    </form>
    {state.stage === "otp" && state.challengeId && copied !== state.challengeId && state.developmentOtp && state.expiresAt &&
      <DevelopmentOtpToast key={state.challengeId} code={state.developmentOtp} expiresAt={state.expiresAt}
        onCopied={() => setCopied(state.challengeId)} />}
  </>;
}
