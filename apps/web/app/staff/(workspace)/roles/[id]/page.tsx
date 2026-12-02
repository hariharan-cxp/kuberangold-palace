import Link from "next/link";
import { Check, Minus, Pencil } from "lucide-react";
import { RoleDeleteForm, RoleResetForm } from "@/components/staff/role-form";
import { Card, DescriptionList, DetailLayout, Note, Timeline } from "@/components/workspace/card";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StaffPermissionView, StaffRole, StaffRoleEvent, StaffTeamMember } from "@/lib/staff/types";
import { day, when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Role" };
const events: Record<StaffRoleEvent["type"], string> = { created: "Created", updated: "Updated", reset: "Reset to default", deleted: "Deleted" };

export default async function StaffRolePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; reset?: string }> }) {
  await requireStaffPage("staff.manage");
  const [{ id }, view] = await Promise.all([params, searchParams]);
  const [{ role, events: history }, permissions, team] = await Promise.all([
    fetchPageData<{ role: StaffRole; events: StaffRoleEvent[] }>("/staff-api/roles/" + encodeURIComponent(id), true),
    fetchPageData<StaffPermissionView[]>("/staff-api/permissions", true), fetchPageData<StaffTeamMember[]>("/staff-api/team", true)]);
  const label = new Map(permissions.map((p) => [p.key, p.label]));
  const groups = [...new Set(permissions.map((p) => p.group))];
  const has = (key: string) => role.admin || role.permissions.includes(key);
  const members = team.filter((m) => m.roleId === role.id && m.active);
  return <>
    <Flash message={view.saved ? "Role saved. Its staff have the new permissions now." : view.reset ? "Role reset to its default permissions." : null} clear={["saved", "reset"]} />
    <PageHeader title={role.name} back={{ href: "/staff/roles", label: "Roles" }}
      badge={role.admin ? <StatusBadge tone="accent">Admin</StatusBadge> : <StatusBadge tone={role.seeded ? "neutral" : "info"}>{role.seeded ? "Ready-made" : "Custom"}</StatusBadge>}
      meta={role.description || undefined}
      actions={!role.admin && <Link className="ws-btn ws-btn--primary" href={`/staff/roles/${id}/edit`}><Pencil aria-hidden />Edit</Link>} />
    <DetailLayout
      main={<>
        {role.admin && <Note>The Admin role always has every permission and can&apos;t be changed.</Note>}
        <Card title="Permissions" description={role.admin ? undefined : `${role.permissions.length} of ${permissions.length} granted`}>
          <div className="ws-dl">{groups.map((g) => <div key={g}><dt>{g}</dt>
            {permissions.filter((p) => p.group === g).map((p) => <dd key={p.key} className="ws-row" style={{ gap: 6, color: has(p.key) ? undefined : "var(--ws-faint)" }}>
              {has(p.key) ? <Check aria-label="Granted" width={14} height={14} color="var(--ws-success)" /> : <Minus aria-label="Not granted" width={14} height={14} />}{p.label}</dd>)}
          </div>)}</div>
        </Card>
        <Card title="History" count={history.length}>
          <Timeline items={history.map((e) => ({ title: events[e.type], detail: `${e.reason} · ${e.permissions.map((p) => label.get(p) ?? p).join(", ") || "No permissions"}`,
            meta: `${when(e.createdAt)} · ${e.staffEmail ?? "—"}` }))} />
        </Card>
      </>}
      side={<>
        <Card title="Details">
          <DescriptionList single items={[["Active staff", role.staffCount], ["Last changed", day(role.updatedAt), role.updatedBy ?? undefined]]} />
        </Card>
        <Card title="Staff with this role" count={members.length}>
          {members.length === 0 ? <p className="ws-muted" style={{ margin: 0 }}>No active staff.</p>
            : <ul className="ws-stack" style={{ listStyle: "none", padding: 0, margin: 0 }}>{members.map((m) =>
              <li key={m.reference}><Link className="ws-link" href={"/staff/team/" + m.reference}>{m.fullName ?? m.email}</Link></li>)}</ul>}
        </Card>
        {!role.admin && (role.seeded ? <Card title="Reset to default"><RoleResetForm role={role} /></Card>
          : <Card title="Delete role"><RoleDeleteForm role={role} /></Card>)}
      </>} />
  </>;
}
