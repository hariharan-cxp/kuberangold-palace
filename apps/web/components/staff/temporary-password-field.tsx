"use client";

import { useState } from "react";

/** A temporary password Admin shares with the staff member; Generate fills a random 16-character one. */
export function TemporaryPasswordField() {
  const [value, setValue] = useState("");
  const generate = () => {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    const bytes = crypto.getRandomValues(new Uint32Array(16));
    setValue(Array.from(bytes, (b) => alphabet[b % alphabet.length]).join(""));
  };
  return <label>Temporary password
    <span className="palace-inline">
      <input name="temporaryPassword" required minLength={14} maxLength={72} value={value} onChange={(e) => setValue(e.target.value)}
        autoComplete="off" spellCheck={false} />
      <button type="button" className="palace-secondary" onClick={generate}>Generate</button>
    </span>
    <small>At least 14 characters. Share it privately; they must replace it when they first sign in.</small>
  </label>;
}
