"use client";

import { useState } from "react";

/** Indian mobile number: a fixed +91, digits only, at most 10. */
export function MobileField({ defaultValue = "", readOnly, error, onEdit }: {
  defaultValue?: string; readOnly?: boolean; error?: string; onEdit?: () => void;
}) {
  const [value, setValue] = useState(defaultValue.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").slice(-10));
  return <label>Mobile number
    <span className={"palace-mobile" + (error ? " palace-invalid" : "")}>
      <span className="palace-mobile-code" aria-hidden="true">+91</span>
      <input name="mobile" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="Enter 10-digit mobile number"
        maxLength={10} value={value} readOnly={readOnly} autoFocus={!readOnly} aria-invalid={Boolean(error)}
        aria-describedby={error ? "mobile-error" : undefined}
        onChange={(e) => { setValue(e.target.value.replace(/\D/g, "").slice(0, 10)); onEdit?.(); }} />
    </span>
    {error && <small className="palace-field-error" id="mobile-error">{error}</small>}
  </label>;
}
