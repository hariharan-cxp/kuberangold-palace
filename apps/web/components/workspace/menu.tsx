"use client";

import { Ellipsis } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** A ⋯ button that opens a short menu of secondary actions. Closes on Escape, outside click or after choosing. */
export function MoreMenu({ label, children, icon }: { label: string; children: (close: () => void) => ReactNode; icon?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: MouseEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", key); };
  }, [open]);
  return <div className="ws-profile" ref={root}>
    <button type="button" className="ws-icon-btn" aria-haspopup="menu" aria-expanded={open} aria-label={label} data-tip={open ? undefined : "More"}
      onClick={() => setOpen((v) => !v)}>{icon ?? <Ellipsis aria-hidden />}</button>
    {open && <div className="ws-menu" role="menu" style={{ minWidth: 200 }}>{children(() => setOpen(false))}</div>}
  </div>;
}
