"use server";

import { refresh } from "next/cache";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";
import { linkStatuses } from "@/lib/staff/status";
import type { StaffCustomerDetail } from "@/lib/staff/customer-types";

export type CustomerFormState = { error?: string; saved?: string };

/** "Check again": looks the customer up in KuberanGold now and reports the outcome. */
export async function staffCheckCustomerLink(_: CustomerFormState, data: FormData): Promise<CustomerFormState> {
  const reference = String(data.get("reference") ?? "").trim();
  let result: StaffCustomerDetail;
  try {
    result = await fetchPalaceApi<StaffCustomerDetail>(`/staff-api/customers/${encodeURIComponent(reference)}/link-check`, { method: "POST" }, true);
  } catch (error) {
    return { error: error instanceof PalaceApiError ? error.message : "Palace couldn't reach KuberanGold. Try again shortly." };
  }
  refresh();
  return { saved: "Checked. KuberanGold link: " + (linkStatuses[result.customer.status]?.label ?? result.customer.status) + "." };
}
