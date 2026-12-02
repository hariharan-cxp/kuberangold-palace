import { RoleForm } from "@/components/staff/role-form";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StaffPermissionView } from "@/lib/staff/types";

export const metadata = { title: "Add role" };

export default async function NewRolePage() {
  await requireStaffPage("staff.manage");
  const permissions = await fetchPageData<StaffPermissionView[]>("/staff-api/permissions", true);
  return <>
    <PageHeader title="Add role" back={{ href: "/staff/roles", label: "Roles" }} />
    <RoleForm permissions={permissions} />
  </>;
}
