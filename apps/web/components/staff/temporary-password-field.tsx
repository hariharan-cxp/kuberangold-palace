"use client";

import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Field } from "@/components/workspace/form";

/** A temporary password the Admin shares with the staff member; Generate fills a random 16-character one. */
export function TemporaryPasswordField() {
  const [value, setValue] = useState("");
  const generate = () => {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    const bytes = crypto.getRandomValues(new Uint32Array(16));
    setValue(Array.from(bytes, (b) => alphabet[b % alphabet.length]).join(""));
  };
  return <div className="ws-row" style={{ alignItems: "flex-end" }}>
    <div style={{ flex: 1, minWidth: 220 }}>
      <Field label="Temporary password" required hint="At least 14 characters.">
        <input name="temporaryPassword" required minLength={14} maxLength={72} value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" spellCheck={false} className="ws-mono" />
      </Field>
    </div>
    <button type="button" className="ws-btn" onClick={generate} style={{ marginBottom: value.length ? 26 : 26 }}><RefreshCw aria-hidden />Generate</button>
  </div>;
}
