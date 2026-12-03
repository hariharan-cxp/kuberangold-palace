import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Pencil } from "lucide-react";
import { ResetPasswordForm, SignOutEverywhereForm } from "@/components/staff/team-member-forms";
import { ActiveSwitch } from "@/components/workspace/active-switch";
import { Card, DescriptionList, DetailLayout, Note, Timeline } from "@/components/workspace/card";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import { staffSetMemberActive } from "@/lib/staff/access-actions";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { staffMemberStatus } from "@/lib/staff/status";
import type { StaffMemberEvent, StaffPermissionView, StaffRole, StaffTeamMember } from "@/lib/staff/types";
import { day, when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Staff member" };
const memberEvents: Record<StaffMemberEvent["type"], string> = {
  created: "Added", role_changed: "Role changed", deactivated: "Deactivated", reactivated: "Reactivated", password_reset: "Temporary password set",
  password_changed: "Changed their password", renamed: "Name changed", signed_out: "Signed out everywhere",
};

export default async function StaffMemberPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ added?: string; saved?: string }> }) {
  const me = await requireStaffPage("staff.manage");
  const [{ reference }, view] = await Promise.all([params, searchParams]);
  const [team, roles, permissions, history] = await Promise.all([fetchPageData<StaffTeamMember[]>("/staff-api/team", true),
    fetchPageData<StaffRole[]>("/staff-api/roles", true), fetchPageData<StaffPermissionView[]>("/staff-api/permissions", true),
    fetchPageData<StaffMemberEvent[]>(`/staff-api/team/${encodeURIComponent(reference)}/events`, true).catch(() => [] as StaffMemberEvent[])]);
  const member = team.find((m) => m.reference === reference);
  if (!member) notFound();
  const role = roles.find((r) => r.id === member.roleId);
  const name = member.fullName ?? member.email;
  const self = member.email === me.email;
  const granted = role?.admin ? permissions : permissions.filter((p) => role?.permissions.includes(p.key));
  const groups = [...new Set(granted.map((p) => p.group))];
  return <>
    <Flash message={view.added ? `${name} added. Share the temporary password privately.` : view.saved ? "Changes saved." : null} clear={["added", "saved"]} />
    <PageHeader title={name} badge={<StatusBadge status={staffMemberStatus(member)} />} back={{ href: "/staff/team", label: "Team" }}
      meta={`${member.reference} · ${member.email}`}
      actions={<Link className="ws-btn ws-btn--primary" href={`/staff/team/${reference}/edit`}><Pencil aria-hidden />Edit</Link>} />
    <DetailLayout
      main={<>
        <Card title="Details">
          <DescriptionList items={[["Name", member.fullName ?? "—"], ["Email", member.email], ["Role", member.roleName],
            ["Added", day(member.createdAt), "by " + (member.createdByName ?? member.createdBy ?? "—")],
            ["Last signed in", member.lastSignedInAt ? when(member.lastSignedInAt) : "—", member.lastSignedInAt ? undefined : "Not recorded yet"]]} />
        </Card>
        <Card title={`What ${member.roleName} can do`} description={role?.admin ? "Admin has every permission." : undefined}
          actions={role && <Link className="ws-link" href={"/staff/roles/" + role.id}>View role</Link>}>
          {granted.length === 0 ? <p className="ws-muted">This role has no permissions yet.</p>
            : <div className="ws-dl">{groups.map((g) => <div key={g}><dt>{g}</dt>
              {granted.filter((p) => p.group === g).map((p) => <dd key={p.key} className="ws-row" style={{ gap: 6 }}><Check aria-hidden width={14} height={14} color="var(--ws-success)" />{p.label}</dd>)}
            </div>)}</div>}
        </Card>
        <Card title="History" count={history.length}>
          <Timeline items={history.map((e) => ({ title: memberEvents[e.type] ?? e.type, detail: e.detail || undefined,
            meta: `${when(e.createdAt)} · ${e.actor === member.email ? "themselves" : e.actorName ?? e.actor}` }))} />
        </Card>
      </>}
      side={<>
        <Card title="Status">
          <div className="ws-row" style={{ justifyContent: "space-between" }}>
            <StatusBadge status={staffMemberStatus(member)} />
            <ActiveSwitch active={member.active} name={name} action={staffSetMemberActive} fields={{ reference, name }} disabled={self} disabledReason="You can't deactivate yourself"
              offMessage="They're signed out everywhere and can't sign in until reactivated. Their past actions stay in every history." />
          </div>
          <p className="ws-muted" style={{ marginBottom: 0 }}>{!member.active ? "Can't sign in." : member.mustChangePassword ? "Hasn't signed in yet; must set a password first." : "Can sign in."}</p>
        </Card>
        {!self && member.active && <Card title="Sign out everywhere"><SignOutEverywhereForm reference={reference} name={name} sessions={member.activeSessions ?? 0} /></Card>}
        {self ? <Note>This is your account. Change your own password from the profile menu.</Note>
          : member.active && <Card title="Reset password"><ResetPasswordForm reference={reference} name={name} /></Card>}
      </>} />
  </>;
}
