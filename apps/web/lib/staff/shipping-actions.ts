"use server";

import { redirect } from "next/navigation";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";
import type { StaffFormState } from "@/lib/staff/staff-actions";

export async function staffSaveDeliveryPin(_: StaffFormState, data: FormData): Promise<StaffFormState> {
  const value = (key: string) => String(data.get(key) ?? "").trim();
  const version = Number(value("version") || "0");
  const pin = value("pin");
  try {
    await fetchPalaceApi(version ? "/shipping/staff/pins/" + encodeURIComponent(pin) : "/shipping/staff/pins", {
      method: version ? "PUT" : "POST",
      body: JSON.stringify({ pin, fee: value("fee"), active: data.get("active") === "on", reason: value("reason"), version }),
    }, true);
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401) redirect("/staff/sign-in");
    return { error: error instanceof PalaceApiError ? error.message : "Palace could not save this PIN code." };
  }
  redirect("/staff/shipping?pin=" + encodeURIComponent(pin) + "&saved=1");
}
