"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";

/** Password input with a Show/Hide toggle. */
export function PasswordField({ label, name, autoComplete, hint, placeholder, error, onEdit }: {
  label: string; name: string; autoComplete: string; hint?: string; placeholder?: string; error?: string; onEdit?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  return <label>{label}
    <span className={"palace-password" + (error ? " palace-invalid" : "")}>
      <input name={name} type={visible ? "text" : "password"} autoComplete={autoComplete} placeholder={placeholder} maxLength={72}
        aria-invalid={Boolean(error)} onChange={onEdit} />
      <button type="button" className="palace-password-toggle" onClick={() => setVisible(!visible)} aria-pressed={visible}
        aria-label={visible ? "Hide password" : "Show password"}>
        <Icon name={visible ? "eye" : "eyeOff"} size={20} />
      </button>
    </span>
    {error ? <small className="palace-field-error">{error}</small> : hint && <small className="palace-hint">{hint}</small>}
  </label>;
}
