"use client";

import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";

/** Four single-digit boxes posted as one `code` field. Typing moves forward, Backspace moves back, paste fills all. */
export function OtpInput({ length = 4 }: { length?: number }) {
  const [digits, setDigits] = useState<string[]>(Array(length).fill(""));
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const focus = (i: number) => boxes.current[Math.max(0, Math.min(length - 1, i))]?.focus();
  const put = (start: number, text: string) => {
    const clean = text.replace(/\D/g, "").slice(0, length - start).split("");
    if (!clean.length) return;
    setDigits((d) => d.map((v, i) => (i >= start && i < start + clean.length ? clean[i - start] : v)));
    focus(start + clean.length);
  };
  const onKey = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i]) { e.preventDefault(); setDigits((d) => d.map((v, j) => (j === i - 1 ? "" : v))); focus(i - 1); }
    if (e.key === "ArrowLeft") focus(i - 1);
    if (e.key === "ArrowRight") focus(i + 1);
  };
  const onPaste = (i: number) => (e: ClipboardEvent<HTMLInputElement>) => { e.preventDefault(); put(i, e.clipboardData.getData("text")); };
  return <fieldset className="palace-otp">
    <legend>OTP</legend>
    <input type="hidden" name="code" value={digits.join("")} />
    <div className="palace-otp-boxes">
      {digits.map((digit, i) => <input key={i} ref={(el) => { boxes.current[i] = el; }} value={digit} inputMode="numeric"
        autoComplete={i === 0 ? "one-time-code" : "off"} aria-label={`Digit ${i + 1} of ${length}`} maxLength={length} autoFocus={i === 0}
        onChange={(e) => { const v = e.target.value.replace(/\D/g, ""); if (!v) setDigits((d) => d.map((x, j) => (j === i ? "" : x))); else put(i, v.length === 2 && digit && v.startsWith(digit) ? v.slice(1) : v); }}
        onKeyDown={onKey(i)} onPaste={onPaste(i)} onFocus={(e) => e.target.select()} />)}
    </div>
  </fieldset>;
}
