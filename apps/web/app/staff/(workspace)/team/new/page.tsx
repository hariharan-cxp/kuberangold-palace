import { AddStaffForm } from "@/components/staff/add-staff-form";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import { requireStaffPage } from "@/lib/staff/staff-access";
import type { StaffRole } from "@/lib/staff/types";

export const metadata = { title: "Add staff member" };

export default async function NewStaffPage() {
  await requireStaffPage("staff.manage");
  const roles = await fetchPageData<StaffRole[]>("/staff-api/roles", true);
  return <>
    <PageHeader title="Add staff member" back={{ href: "/staff/team", label: "Team" }} />
    <AddStaffForm roles={roles} />
  </>;
}
