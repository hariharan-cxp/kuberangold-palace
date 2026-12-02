"use client";

import { Archive, FilePen, Send } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { Dialog } from "@/components/workspace/dialog";
import { MoreMenu } from "@/components/workspace/menu";
import { toast } from "@/components/workspace/toast";
import { staffSetProductStatus } from "@/lib/staff/staff-actions";

const options = [
  { status: "published", label: "Publish", icon: Send },
  { status: "draft", label: "Move to draft", icon: FilePen },
  { status: "archived", label: "Archive", icon: Archive },
];

/** Products have three states, so the list's status control is a short menu: Publish, Move to draft, Archive (which asks first). */
export function ProductStatusMenu({ slug, name, status, buttons }: { slug: string; name: string; status: string; buttons?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const chosen = useRef<HTMLInputElement>(null);
  // Toast from the result: in a filtered tab the row leaves the list and unmounts once its status changes.
  const action = (data: FormData) => startTransition(async () => {
    const result = await staffSetProductStatus({}, data);
    if (result.error) toast(result.error, "critical");
    else if (result.saved) toast(result.saved);
  });
  const choose = (next: string) => {
    if (next === "archived") { setConfirm(true); return; }
    if (chosen.current) chosen.current.value = next;
    form.current?.requestSubmit();
  };
  const available = options.filter((o) => o.status !== status);
  return <form ref={form} action={action} style={{ display: "contents" }}>
    <input type="hidden" name="slug" value={slug} /><input type="hidden" name="name" value={name} />
    <input ref={chosen} type="hidden" name="status" defaultValue="" />
    {buttons ? <div className="ws-row">{available.map(({ status: s, label, icon: Icon }) =>
      <button key={s} type="button" className={"ws-btn" + (s === "published" ? " ws-btn--primary" : "")} disabled={pending} onClick={() => choose(s)}>
        <Icon aria-hidden />{label}</button>)}</div>
      : <MoreMenu label={"Change status of " + name}>{(close) => available.map(({ status: s, label, icon: Icon }) =>
        <button key={s} type="button" role="menuitem" className="ws-menu-item" disabled={pending} onClick={() => { close(); choose(s); }}>
          <Icon aria-hidden />{label}</button>)}</MoreMenu>}
    <Dialog open={confirm} onClose={() => setConfirm(false)} title={`Archive ${name}?`} actions={<>
      <button type="button" className="ws-btn" onClick={() => setConfirm(false)}>Keep</button>
      <button type="button" className="ws-btn ws-btn--danger" onClick={() => {
        setConfirm(false);
        if (chosen.current) chosen.current.value = "archived";
        form.current?.requestSubmit();
      }}>Archive</button>
    </>}><p>Archived products leave the storefront and can&apos;t be bought. Past orders keep them. You can publish it again later.</p></Dialog>
  </form>;
}
