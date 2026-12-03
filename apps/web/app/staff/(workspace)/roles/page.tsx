import Link from "next/link";
import { Columns3, Plus } from "lucide-react";
import { DataTable, PrimaryCell } from "@/components/workspace/data-table";
import { EmptyState } from "@/components/workspace/empty-state";
import { PageHeader } from "@/components/workspace/page-header";
import { EditAction, RowActions, ViewAction } from "@/components/workspace/row-actions";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Flash } from "@/components/workspace/toast";
import { fetchPageData } from "@/lib/api/palace-api";
import type { ListParams } from "@/lib/staff/list";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StaffPermissionView, StaffRole } from "@/lib/staff/types";
import { day } from "@/lib/stock/stock-labels";

export const metadata = { title: "Roles" };
const base = "/staff/roles";

/** Roles bundle permissions. Ready-made roles can be adjusted and reset; custom roles can be deleted once no one uses them. */
export default async function StaffRolesPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  await requireStaffPage("staff.manage");
  const [params, roles, permissions] = await Promise.all([searchParams, fetchPageData<StaffRole[]>("/staff-api/roles", true),
    fetchPageData<StaffPermissionView[]>("/staff-api/permissions", true)]);
  return <>
    <Flash message={params.deleted ? "Role deleted." : null} clear={["deleted"]} />
    <PageHeader title="Roles" count={roles.length} meta="A role decides which sections and actions its staff can use."
      actions={<><Link className="ws-btn" href={base + "/compare"}><Columns3 aria-hidden />Compare roles</Link>
        <Link className="ws-btn ws-btn--primary" href={base + "/new"}><Plus aria-hidden />Add role</Link></>} />
    <div className="ws-card ws-list">
      <DataTable caption="Roles" rows={roles} rowKey={(r) => r.id} params={params} basePath={base}
        empty={<EmptyState title="No roles" />}
        columns={[
          { key: "name", header: "Role", primary: true, sort: (r) => r.name, cell: (r) => <PrimaryCell href={`${base}/${r.id}`} title={r.name} sub={r.description || undefined} /> },
          { key: "type", header: "Type", hide: "sm", cell: (r) => r.admin ? <StatusBadge tone="accent">Admin</StatusBadge> : r.seeded
            ? <span className="ws-badges"><StatusBadge tone="neutral">Ready-made</StatusBadge>{r.changedFromDefault && <StatusBadge tone="warning">Changed</StatusBadge>}</span>
            : <StatusBadge tone="info">Custom</StatusBadge> },
          { key: "perms", header: "Permissions", align: "end", sort: (r) => r.admin ? permissions.length : r.permissions.length,
            cell: (r) => r.admin ? "All" : `${r.permissions.length} of ${permissions.length}` },
          { key: "staff", header: "Active staff", align: "end", sort: (r) => r.staffCount, cell: (r) => r.staffCount },
          { key: "updated", header: "Last changed", hide: "md", sort: (r) => r.updatedAt, cell: (r) => <>{day(r.updatedAt)}<small>{r.updatedBy ?? "—"}</small></> },
        ]}
        actions={(r) => <RowActions>
          <ViewAction href={`${base}/${r.id}`} name={r.name} />
          {!r.admin && <EditAction href={`${base}/${r.id}/edit`} name={r.name} />}
        </RowActions>} />
    </div>
  </>;
}
