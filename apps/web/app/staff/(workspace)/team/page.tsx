import Link from "next/link";
import { redirect } from "next/navigation";
import { UserPlus } from "lucide-react";
import { ActiveSwitch } from "@/components/workspace/active-switch";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { FilterBar, Tabs } from "@/components/workspace/filter-bar";
import { PageHeader } from "@/components/workspace/page-header";
import { EditAction, RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { fetchPageData } from "@/lib/api/palace-api";
import { staffSetMemberActive } from "@/lib/staff/access-actions";
import { matches, param, type ListParams } from "@/lib/staff/list";
import { requireStaffPage } from "@/lib/staff/staff-access";
import { staffMemberStatus } from "@/lib/staff/status";
import type { StaffTeamMember } from "@/lib/staff/types";
import { day, when } from "@/lib/stock/stock-labels";

export const metadata = { title: "Team" };
const base = "/staff/team";

/** Everyone who can sign in to the staff workspace. Palace always keeps at least one active Admin. */
export default async function StaffTeamPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const me = await requireStaffPage("staff.manage");
  const params = await searchParams;
  if (param(params, "new")) redirect(base + "/new");
  const team = await fetchPageData<StaffTeamMember[]>("/staff-api/team", true);
  const q = param(params, "q"), status = param(params, "status");
  const searched = team.filter((m) => matches(q, m.fullName, m.email, m.reference, m.roleName));
  const rows = searched.filter((m) => !status || (status === "active") === m.active);
  return <>
    <PageHeader title="Team" count={team.length} meta="Everyone who can sign in to this workspace. Deactivating someone signs them out everywhere."
      actions={<Link className="ws-btn ws-btn--primary" href={base + "/new"}><UserPlus aria-hidden />Add staff member</Link>} />
    <Tabs label="Staff status" params={params} basePath={base} tabs={[
      { value: "", label: "All", count: searched.length }, { value: "active", label: "Active", count: searched.filter((m) => m.active).length },
      { value: "inactive", label: "Inactive", count: searched.filter((m) => !m.active).length }]} />
    <div className="ws-card ws-list">
      <FilterBar basePath={base} params={params} keep={["status"]} search={{ param: "q", placeholder: "Search name, email, KP-STF number or role" }} />
      <DataTable caption="Staff" rows={rows} rowKey={(m) => m.reference} params={params} basePath={base} muted={(m) => !m.active}
        empty={<EmptyState filtered clearHref={base} title="No staff match" />}
        columns={[
          { key: "name", header: "Staff member", primary: true, sort: (m) => m.fullName ?? m.email, cell: (m) => <PrimaryCell href={`${base}/${m.reference}`}
            title={<>{m.fullName ?? m.email}{m.email === me.email && <span className="ws-optional">You</span>}</>} sub={m.email} /> },
          { key: "role", header: "Role", sort: (m) => m.roleName, cell: (m) => m.roleName },
          { key: "status", header: "Status", cell: (m) => <StatusBadge status={staffMemberStatus(m)} /> },
          { key: "seen", header: "Last signed in", hide: "md", sort: (m) => m.lastSignedInAt ?? "", cell: (m) => m.lastSignedInAt
            ? <>{when(m.lastSignedInAt)}{(m.activeSessions ?? 0) > 0 && <small>Signed in on {m.activeSessions} device{m.activeSessions === 1 ? "" : "s"}</small>}</> : "—" },
          { key: "added", header: "Added", hide: "md", sort: (m) => m.createdAt, cell: (m) => <>{day(m.createdAt)}<small>by {m.createdByName ?? m.createdBy ?? "—"}</small></> },
        ]}
        actions={(m) => <RowActions>
          <ViewAction href={`${base}/${m.reference}`} name={m.fullName ?? m.email} />
          <EditAction href={`${base}/${m.reference}/edit`} name={m.fullName ?? m.email} />
          <ActiveSwitch active={m.active} name={m.fullName ?? m.email} action={staffSetMemberActive} fields={{ reference: m.reference, name: m.fullName ?? m.email }}
            disabled={m.email === me.email} disabledReason="You can't deactivate yourself"
            offMessage="They're signed out everywhere and can't sign in until reactivated. Their past actions stay in every history." />
        </RowActions>} />
    </div>
  </>;
}
