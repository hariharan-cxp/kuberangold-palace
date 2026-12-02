import Link from "next/link";
import { Eye, Pencil } from "lucide-react";
import type { ReactNode } from "react";

/** The row actions, always in this order: View, Edit, Active switch. */
export function RowActions({ children }: { children: ReactNode }) {
  return <div className="ws-row-actions">{children}</div>;
}

export function ViewAction({ href, name }: { href: string; name: string }) {
  return <Link className="ws-icon-btn" href={href} aria-label={"View " + name} data-tip="View"><Eye aria-hidden /></Link>;
}

export function EditAction({ href, name }: { href: string; name: string }) {
  return <Link className="ws-icon-btn" href={href} aria-label={"Edit " + name} data-tip="Edit"><Pencil aria-hidden /></Link>;
}
