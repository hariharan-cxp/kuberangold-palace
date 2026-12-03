"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";
import type { BulkPinResult, DeliveryPin } from "@/lib/shipping/types";
import type { StaffFormState } from "@/lib/staff/staff-actions";

export async function staffSaveDeliveryPin(_: StaffFormState, data: FormData): Promise<StaffFormState> {
  const value = (key: string) => String(data.get(key) ?? "").trim();
  const version = Number(value("version") || "0");
  const pin = value("pin");
  try {
    await fetchPalaceApi(version ? "/shipping/staff/pins/" + encodeURIComponent(pin) : "/shipping/staff/pins", {
      method: version ? "PUT" : "POST",
      body: JSON.stringify({ pin, fee: value("fee"), active: data.get("active") === "on", reason: value("reason"), version,
        area: data.has("area") ? value("area") : null }),
    }, true);
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401) redirect("/staff/sign-in");
    return { error: error instanceof PalaceApiError ? error.message : "Palace could not save this PIN code." };
  }
  redirect(`/staff/shipping/${pinSlug(pin)}?saved=${version ? "updated" : "added"}`);
}

export type BulkPinState = StaffFormState & { added?: string[]; alreadyListed?: string[] };

/** Adds many PIN codes at once: a pasted list or ranges, with one fee, area and status. Already listed codes are left as they are. */
export async function staffAddManyPins(_: BulkPinState, data: FormData): Promise<BulkPinState> {
  const value = (key: string) => String(data.get(key) ?? "").trim();
  try {
    const result = await fetchPalaceApi<BulkPinResult>("/shipping/staff/pins/bulk", { method: "POST", body: JSON.stringify({
      pins: value("pins"), fee: value("fee"), area: value("area"), active: data.get("active") === "on", reason: value("reason"),
    }) }, true);
    refresh();
    return { added: result.added, alreadyListed: result.alreadyListed };
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401) redirect("/staff/sign-in");
    return { error: error instanceof PalaceApiError ? error.message : "Palace could not add these PIN codes." };
  }
}

/** "*" (every other PIN code) is "all" in staff URLs. */
const pinSlug = (pin: string) => pin === "*" ? "all" : encodeURIComponent(pin);

async function setPinActive(pin: string, active: boolean, reason: string) {
  const current = (await fetchPalaceApi<DeliveryPin[]>("/shipping/staff/pins?query=&status=", undefined, true)).find((p) => p.pin === pin);
  if (!current) throw new PalaceApiError(404, `PIN code ${pin} no longer exists.`);
  if (current.active === active) return;
  await fetchPalaceApi("/shipping/staff/pins/" + encodeURIComponent(pin), {
    method: "PUT", body: JSON.stringify({ pin, fee: current.fee, active, reason, version: current.version }),
  }, true);
}

/** A PIN code's Active switch. Deactivating asks for the reason the history records. */
export async function staffSetPinActive(_: StaffFormState, data: FormData): Promise<StaffFormState> {
  const pin = String(data.get("pin") ?? "");
  const active = data.get("active") === "true";
  try {
    await setPinActive(pin, active, String(data.get("reason") ?? "").trim() || "Activated from the PIN code list");
  } catch (error) {
    return { error: error instanceof PalaceApiError ? error.message : "Palace could not change this PIN code." };
  }
  refresh();
  return { saved: `${pin === "*" ? "All other PIN codes" : "PIN code " + pin} ${active ? "activated" : "deactivated"}.` };
}

/** Activate or deactivate every selected PIN code. */
export async function staffBulkPinActive(_: StaffFormState, data: FormData): Promise<StaffFormState> {
  const active = data.get("bulk") === "activate";
  const pins = data.getAll("pin").map(String);
  if (pins.length === 0) return { error: "Select PIN codes first." };
  const failed: string[] = [];
  for (const pin of pins) {
    try {
      await setPinActive(pin, active, active ? "Activated in bulk from the PIN code list" : "Deactivated in bulk from the PIN code list");
    } catch (error) {
      failed.push(`${pin}: ${error instanceof PalaceApiError ? error.message : "not saved"}`);
    }
  }
  refresh();
  const done = pins.length - failed.length;
  if (failed.length) return { error: `${done} of ${pins.length} changed. Not changed: ${failed.join("; ")}` };
  return { saved: `${done} PIN code${done === 1 ? "" : "s"} ${active ? "activated" : "deactivated"}.` };
}
