"use client";

import { useEffect, useState } from "react";

/** Local review only: the copyable development OTP, shown when DEVELOPMENT_OTP_PREVIEW_ENABLED is on. */
export function DevelopmentOtpToast({ code, expiresAt, onCopied }: { code: string; expiresAt: number; onCopied: () => void }) {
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
