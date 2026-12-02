"use client";

import { useActionState, useEffect, useState } from "react";
import { customerSignIn } from "@/lib/account/customer-session-actions";

function DevelopmentOtpToast({ code, expiresAt, onCopied }: { code: string; expiresAt: number; onCopied: () => void }) {
  const [expired, setExpired] = useState(false);
  const [copyError, setCopyError] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt]);

  async function copy() {
    if (Date.now() >= expiresAt) {
      setExpired(true);
      return;
    }
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(code);
      else {
        const input = document.createElement("textarea");
        input.value = code;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        try {
          input.select();
          if (!document.execCommand("copy")) throw new Error("Clipboard unavailable");
        } finally {
          input.remove();
        }
      }
      onCopied();
    } catch {
      setCopyError(true);
    }
  }

  if (expired) return null;
  return <aside className="palace-otp-toast" aria-label="Development OTP">
    <span role="status">Development OTP <strong>{code}</strong></span>
    <button type="button" onClick={copy}>Copy</button>
    {copyError && <span role="alert">Copy unavailable. Enter the code manually.</span>}
  </aside>;
}

export function OtpSignInForm({ signUp = false }: { signUp?: boolean }) {
  const [state, action, pending] = useActionState(customerSignIn, {});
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
  return <>
    <form action={action} className="palace-editor">
      {state.challengeId ? <>
        <p>Enter the six-digit code for <strong>{state.mobile}</strong>.</p>
        <label>Verification code<input name="code" inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9]{6}" maxLength={6} required /></label>
        <button name="intent" value="verify" disabled={pending}>{signUp ? "Verify and continue" : "Verify and sign in"}</button>
        <div className="palace-inline">
          <button className="palace-secondary" name="intent" value="resend" formNoValidate disabled={pending || remaining > 0}>
            {remaining > 0 ? "Resend in " + remaining + "s" : "Resend code"}
          </button>
          <button className="palace-secondary" name="intent" value="edit" formNoValidate disabled={pending}>Change number</button>
        </div>
      </> : <>
        <label>Mobile number<input name="mobile" type="tel" autoComplete="tel" placeholder="10-digit Indian mobile number"
          maxLength={18} required /></label>
        <button name="intent" value="request" disabled={pending}>{pending ? "Requesting…" : "Get verification code"}</button>
      </>}
      {state.error && <p role="alert">{state.error}</p>}
    </form>
    {state.challengeId && copied !== state.challengeId && state.developmentOtp && state.expiresAt &&
      <DevelopmentOtpToast key={state.challengeId} code={state.developmentOtp} expiresAt={state.expiresAt}
        onCopied={() => setCopied(state.challengeId)} />}
  </>;
}
