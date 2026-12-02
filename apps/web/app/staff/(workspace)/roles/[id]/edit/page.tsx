import { redirect } from "next/navigation";
import { RoleForm } from "@/components/staff/role-form";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StaffPermissionView, StaffRole } from "@/lib/staff/types";

export const metadata = { title: "Edit role" };

export default async function EditRolePage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("staff.manage");
  const { id } = await params;
  const [{ role }, permissions] = await Promise.all([fetchPageData<{ role: StaffRole }>("/staff-api/roles/" + encodeURIComponent(id), true),
    fetchPageData<StaffPermissionView[]>("/staff-api/permissions", true)]);
  if (role.admin) redirect("/staff/roles/" + id);
  return <>
    <PageHeader title={"Edit " + role.name} back={{ href: "/staff/roles/" + id, label: role.name }} meta={`${role.staffCount} active staff use this role`} />
    <RoleForm key={role.updatedAt} role={role} permissions={permissions} />
  </>;
}
