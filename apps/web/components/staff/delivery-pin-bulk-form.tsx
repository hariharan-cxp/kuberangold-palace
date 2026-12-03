"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { Choice, Field, FormActions, FormError, RequiredLegend, Row, Section } from "@/components/workspace/form";
import { staffAddManyPins } from "@/lib/staff/shipping-actions";

/** Counts what the pasted text would add, as the server reads it: codes and ranges, separated by commas, spaces or new lines. */
function count(text: string): { codes: number; bad: string[] } {
  const seen = new Set<string>(), bad: string[] = [];
  for (const token of text.replace(/\s*[-–]\s*/g, "-").split(/[\s,;]+/).filter(Boolean)) {
    const range = token.split(/[-–]/);
    if (range.length === 2 && /^[1-9]\d{5}$/.test(range[0]) && /^[1-9]\d{5}$/.test(range[1]) && Number(range[1]) >= Number(range[0])) {
      for (let p = Number(range[0]); p <= Number(range[1]) && seen.size <= 1000; p++) seen.add(String(p));
    } else if (/^[1-9]\d{5}$/.test(token)) seen.add(token);
    else bad.push(token);
  }
  return { codes: seen.size, bad };
}

/** Add many delivery PIN codes with one fee, area and status, for example when opening delivery to a new city. */
export function DeliveryPinBulkForm() {
  const [state, action, pending] = useActionState(staffAddManyPins, {});
  const [text, setText] = useState("");
  const { codes, bad } = useMemo(() => count(text), [text]);
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    {state.added && <div className="ws-bulk-result" role="status">
      <p><strong>{state.added.length} PIN code{state.added.length === 1 ? "" : "s"} added.</strong>{state.added.length > 0 && <> {state.added.slice(0, 12).join(", ")}{state.added.length > 12 ? "…" : ""}</>}</p>
      {state.alreadyListed && state.alreadyListed.length > 0 && <p>{state.alreadyListed.length} already listed, left as they were: {state.alreadyListed.slice(0, 12).join(", ")}{state.alreadyListed.length > 12 ? "…" : ""}</p>}
      <p><Link className="ws-link" href="/staff/shipping">Back to Shipping</Link></p>
    </div>}
    <Section title="PIN codes" description="Paste codes or ranges, separated by commas, spaces or new lines. Up to 1,000 at a time.">
      <Field label="PIN codes" required hint={text.trim() ? `${codes > 1000 ? "More than 1,000" : codes} PIN code${codes === 1 ? "" : "s"}${bad.length ? ` · not understood: ${bad.slice(0, 5).join(", ")}` : ""}` : "For example: 641001-641050, 641062, 641108"}>
        <textarea name="pins" required rows={5} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} className="ws-mono" placeholder={"641001-641050\n641062, 641108"} /></Field>
      <Row>
        <Field label="Delivery fee (₹)" required hint="The same for every code. 0 for free delivery."><input name="fee" required inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" /></Field>
        <Field label="Area" optional hint="For example Coimbatore."><input name="area" maxLength={80} autoComplete="off" /></Field>
      </Row>
    </Section>
    <Section as="fieldset" title="Status">
      <div className="ws-choices">
        <Choice type="radio" name="active" value="on" defaultChecked hint="Customers can check out to these PIN codes straight away.">Active</Choice>
        <Choice type="radio" name="active" value="off" hint="Added but blocked until you activate them.">Inactive</Choice>
      </div>
    </Section>
    <Section title="Reason">
      <Field label="Reason for this change" required hint="Kept in each PIN code's history."><input name="reason" required minLength={3} maxLength={250} placeholder="For example: opening delivery to Coimbatore" /></Field>
    </Section>
    <FormActions cancelHref="/staff/shipping" submitLabel={codes ? `Add ${codes > 1000 ? "" : codes + " "}PIN code${codes === 1 ? "" : "s"}` : "Add PIN codes"} pending={pending}
      note="PIN codes already listed are left as they are." />
  </form>;
}
