import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Pencil } from "lucide-react";
import { ResetPasswordForm } from "@/components/staff/team-member-forms";
import { ActiveSwitch } from "@/components/workspace/active-switch";
import { Card, DescriptionList, DetailLayout, Note } from "@/components/workspace/card";
import { PageHeader } from "@/components/workspace/page-header";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import { staffSetMemberActive } from "@/lib/staff/access-actions";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { staffMemberStatus } from "@/lib/staff/status";
import type { StaffPermissionView, StaffRole, StaffTeamMember } from "@/lib/staff/types";
import { day } from "@/lib/stock/stock-labels";

export const metadata = { title: "Staff member" };

export default async function StaffMemberPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ added?: string; saved?: string }> }) {
  const me = await requireStaffPage("staff.manage");
  const [{ reference }, view] = await Promise.all([params, searchParams]);
  const [team, roles, permissions] = await Promise.all([fetchPageData<StaffTeamMember[]>("/staff-api/team", true),
    fetchPageData<StaffRole[]>("/staff-api/roles", true), fetchPageData<StaffPermissionView[]>("/staff-api/permissions", true)]);
  const member = team.find((m) => m.reference === reference);
  if (!member) notFound();
  const role = roles.find((r) => r.id === member.roleId);
  const name = member.fullName ?? member.email;
  const self = member.email === me.email;
  const granted = role?.admin ? permissions : permissions.filter((p) => role?.permissions.includes(p.key));
  const groups = [...new Set(granted.map((p) => p.group))];
  return <>
    <Flash message={view.added ? `${name} added. Share the temporary password privately.` : view.saved ? "Role changed." : null} clear={["added", "saved"]} />
    <PageHeader title={name} badge={<StatusBadge status={staffMemberStatus(member)} />} back={{ href: "/staff/team", label: "Team" }}
      meta={`${member.reference} · ${member.email}`}
      actions={!self && member.active && <Link className="ws-btn ws-btn--primary" href={`/staff/team/${reference}/edit`}><Pencil aria-hidden />Change role</Link>} />
    <DetailLayout
      main={<>
        <Card title="Details">
          <DescriptionList items={[["Name", member.fullName ?? "—"], ["Email", member.email], ["Role", member.roleName],
            ["Added", day(member.createdAt), "by " + (member.createdBy ?? "—")]]} />
        </Card>
        <Card title={`What ${member.roleName} can do`} description={role?.admin ? "Admin has every permission." : undefined}
          actions={role && <Link className="ws-link" href={"/staff/roles/" + role.id}>View role</Link>}>
          {granted.length === 0 ? <p className="ws-muted">This role has no permissions yet.</p>
            : <div className="ws-dl">{groups.map((g) => <div key={g}><dt>{g}</dt>
              {granted.filter((p) => p.group === g).map((p) => <dd key={p.key} className="ws-row" style={{ gap: 6 }}><Check aria-hidden width={14} height={14} color="var(--ws-success)" />{p.label}</dd>)}
            </div>)}</div>}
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
        {self ? <Note>This is your account. Change your own password from the profile menu.</Note>
          : member.active && <Card title="Reset password"><ResetPasswordForm reference={reference} name={name} /></Card>}
      </>} />
  </>;
}
