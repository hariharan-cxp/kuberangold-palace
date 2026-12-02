"use server";

import { redirect } from "next/navigation";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";

export type ReleaseFormState = { error?: string };

/** Release for packing: hands a paid order to fulfilment. Needs orders.release. */
export async function staffReleaseOrder(_: ReleaseFormState, data: FormData): Promise<ReleaseFormState> {
  const number = String(data.get("number") ?? "");
  try {
    await fetchPalaceApi(`/staff-api/orders/${encodeURIComponent(number)}/release`,
      { method: "POST", body: JSON.stringify({ note: String(data.get("note") ?? "").trim() }) }, true);
  } catch (error) {
    return { error: error instanceof PalaceApiError ? error.message : "Palace could not release this order." };
  }
  redirect(`/staff/orders/${encodeURIComponent(number)}?done=released`);
}
