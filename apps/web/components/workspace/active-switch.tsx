"use client";

import { useRef, useState, useTransition } from "react";
import { Dialog } from "@/components/workspace/dialog";
import { toast } from "@/components/workspace/toast";

export type ActionState = { error?: string; saved?: string };
type Action = (state: ActionState, data: FormData) => Promise<ActionState>;

/**
 * The Active / Inactive switch used in every list and on view pages. Turning a record off always asks first and says what
 * changes; turning it on happens straight away. With askReason, the dialog asks for the reason the history records.
 */
export function ActiveSwitch({ active, name, action, fields, offMessage, askReason, disabled, disabledReason }: {
  active: boolean; name: string; action: Action; fields: Record<string, string>; offMessage: string; askReason?: boolean;
  disabled?: boolean; disabledReason?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  // The toast comes from the result itself, not component state: after the change the row may leave this page
  // (another tab, or another page of the list) and unmount before an effect could run.
  const run = (data: FormData) => startTransition(async () => {
    const result = await action({}, data);
    if (result.error) toast(result.error, "critical");
    else if (result.saved) toast(result.saved);
  });
  const tip = disabled && disabledReason ? disabledReason : active ? "Deactivate" : "Activate";
  return <form ref={form} action={run}>
    {Object.entries(fields).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
    <input type="hidden" name="active" value={String(!active)} />
    <button type={active ? "button" : "submit"} role="switch" aria-checked={active} className="ws-switch" disabled={pending || disabled}
      aria-label={(active ? "Deactivate " : "Activate ") + name} data-tip={tip} onClick={active ? () => setOpen(true) : undefined}>
      <span className="ws-switch-track" aria-hidden />
    </button>
    <Dialog open={open} onClose={() => setOpen(false)} title={"Deactivate " + name + "?"} actions={<>
      <button type="button" className="ws-btn" onClick={() => setOpen(false)}>Keep active</button>
      <button type="button" className="ws-btn ws-btn--danger" onClick={() => {
        if (!form.current?.reportValidity()) return;
        setOpen(false);
        form.current?.requestSubmit();
      }}>Deactivate</button>
    </>}>
      <p>{offMessage}</p>
      {askReason && <label className="ws-field"><span className="ws-label">Reason<span className="ws-required" aria-hidden>*</span></span>
        <input name="reason" required={open} minLength={3} maxLength={250} placeholder="For example: courier no longer serves this area" /></label>}
    </Dialog>
  </form>;
}
