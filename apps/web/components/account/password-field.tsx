"use client";

import { useState } from "react";

/** Password input with a Show/Hide toggle. */
export function PasswordField({ label, name, autoComplete, hint }: { label: string; name: string; autoComplete: string; hint?: string }) {
  const [visible, setVisible] = useState(false);
  return <label>{label}
    <span className="palace-password">
      <input name={name} type={visible ? "text" : "password"} autoComplete={autoComplete} required minLength={8} maxLength={72} />
      <button type="button" className="palace-password-toggle" onClick={() => setVisible(!visible)} aria-pressed={visible}>
        {visible ? "Hide" : "Show"}
      </button>
    </span>
    {hint && <small className="palace-hint">{hint}</small>}
  </label>;
}
