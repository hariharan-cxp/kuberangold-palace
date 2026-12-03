"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import type { ActionState } from "@/components/workspace/active-switch";
import { toast } from "@/components/workspace/toast";

const boxes = (form: string) => Array.from(document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][form="${form}"][data-row]`));

/** The header checkbox: selects or clears every row on this page, and shows a mixed state when only some are selected. */
export function SelectAll({ form, label }: { form: string; label: string }) {
  const [state, setState] = useState<"none" | "some" | "all">("none");
  useEffect(() => {
    const update = () => {
      const all = boxes(form), checked = all.filter((box) => box.checked).length;
      setState(checked === 0 ? "none" : checked === all.length ? "all" : "some");
    };
    document.addEventListener("change", update);
    return () => document.removeEventListener("change", update);
  }, [form]);
  return <input type="checkbox" className="ws-check" aria-label={label} checked={state === "all"}
    ref={(el) => { if (el) el.indeterminate = state === "some"; }}
    onChange={(event) => {
      boxes(form).forEach((box) => { box.checked = event.target.checked; });
      document.dispatchEvent(new Event("change"));
    }} />;
}

/**
 * Appears above a list when rows are selected: the count and the bulk actions, which replace the search bar until the selection
 * is cleared (Shopify Polaris index-table pattern). The action reports how many records changed.
 */
export function BulkBar({ form, action, children, noun }: {
  form: string; action?: (state: ActionState, data: FormData) => Promise<ActionState>; children: ReactNode; noun: [string, string];
}) {
  const [count, setCount] = useState(0);
  // Without an action the bar only offers buttons that read the selection themselves (for example Print packing slips).
  const [state, run, pending] = useActionState(action ?? (async (s: ActionState) => s), {});
  useEffect(() => {
    const update = () => setCount(boxes(form).filter((box) => box.checked).length);
    document.addEventListener("change", update);
    return () => document.removeEventListener("change", update);
  }, [form]);
  useEffect(() => {
    if (state.error) toast(state.error, "critical");
    if (state.saved) {
      toast(state.saved);
      boxes(form).forEach((box) => { box.checked = false; });
      setCount(0);
    }
  }, [state, form]);
  return <form id={form} action={run} hidden={count === 0} className="ws-bulkbar" aria-busy={pending}>
    <strong>{count} {count === 1 ? noun[0] : noun[1]} selected</strong>
    {children}
    <button type="button" className="ws-btn ws-btn--small ws-btn--ghost" onClick={() => {
      boxes(form).forEach((box) => { box.checked = false; });
      document.dispatchEvent(new Event("change"));
    }}>Clear</button>
  </form>;
}
