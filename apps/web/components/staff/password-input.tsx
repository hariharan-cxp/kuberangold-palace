"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type InputHTMLAttributes } from "react";

/** A password field with a Show / Hide button. */
export function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [shown, setShown] = useState(false);
  return <span className="ws-password">
    <input {...props} type={shown ? "text" : "password"} />
    <button type="button" className="ws-icon-btn" onClick={() => setShown((v) => !v)} aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown}>
      {shown ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
    </button>
  </span>;
}
