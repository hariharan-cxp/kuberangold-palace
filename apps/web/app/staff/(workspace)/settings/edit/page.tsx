import { SettingsForm } from "@/components/staff/settings-form";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData, fetchPalaceApi } from "@/lib/api/palace-api";
import type { PalaceSetting } from "@/lib/staff/payment-review-types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Edit settings" };

export default async function EditSettingsPage() {
  await requireStaffPage("settings.manage");
  const [{ settings }, states] = await Promise.all([fetchPageData<{ settings: PalaceSetting[] }>("/staff-api/settings", true),
    fetchPalaceApi<string[]>("/customer-api/addresses/states")]);
  const values = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  return <>
    <PageHeader title="Edit settings" back={{ href: "/staff/settings", label: "Settings" }} meta="Only Admin can change settings. Every change is recorded." />
    <SettingsForm key={settings.map((s) => s.updatedAt).join()} values={values} states={states} />
  </>;
}
