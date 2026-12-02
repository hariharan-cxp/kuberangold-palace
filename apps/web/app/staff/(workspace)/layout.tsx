import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { WorkspaceShell, type ShellGroup } from "@/components/workspace/shell";
import { fetchPalaceApi } from "@/lib/api/palace-api";
import { navGroups, shortcutActions } from "@/lib/staff/navigation";
import { can, currentStaff } from "@/lib/staff/staff-access";

const count = async <T,>(path: string, pick: (data: T) => number) => {
  try {
    return pick(await fetchPalaceApi<T>(path, undefined, true));
  } catch {
    return 0;
  }
};

/**
 * The workspace frame for every staff page except sign-in and password. The sidebar shows only the sections this member's role
 * allows, with a count of work waiting on Orders, Payments, Returns and Refunds.
 */
export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const member = await currentStaff();
  if (!member) redirect("/staff/sign-in");
  if (member.mustChangePassword) redirect("/staff/password");
  const orders = can(member, "orders.view");
  const [orderWork, payments, returns, refunds] = await Promise.all([
    orders ? count<{ ready: number; pack: number; dispatch: number; problems: number }>("/staff-api/orders/summary",
      (s) => (can(member, "orders.release") ? s.ready : 0) + s.pack + s.dispatch + s.problems) : 0,
    can(member, "payments.approve") ? count<{ awaiting: number }>("/staff-api/payments/summary", (s) => s.awaiting) : 0,
    orders ? count<{ requested: number; approved: number; picked_up: number }>("/staff-api/returns/summary", (s) => s.requested + s.approved + s.picked_up) : 0,
    orders ? count<{ failed: number; needed: number }>("/staff-api/refunds/summary", (s) => s.failed + s.needed) : 0,
  ]);
  const badges: Record<string, number> = { "/staff/orders": orderWork, "/staff/payments": payments, "/staff/returns": returns, "/staff/refunds": refunds };
  const groups: ShellGroup[] = navGroups.map((group) => ({
    title: group.title,
    sections: group.sections.filter((s) => s.anyOf.length === 0 || s.anyOf.some((p) => can(member, p)))
      .map(({ href, label, icon, search }) => ({ href, label, icon, search, badge: badges[href], badgeTone: href === "/staff/refunds" ? "critical" as const : undefined })),
  })).filter((group) => group.sections.length > 0);
  const shortcuts = shortcutActions.filter((s) => can(member, s.permission)).map(({ href, label, icon }) => ({ href, label, icon }));
  return <WorkspaceShell groups={groups} shortcuts={shortcuts}
    member={{ name: member.fullName ?? member.email, email: member.email, role: member.roleName, reference: member.reference }}>
    {children}
  </WorkspaceShell>;
}
