"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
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

export type OrderFormState = { error?: string; saved?: string };

/** Release several paid orders for packing at once. Each succeeds or fails on its own; the message lists any that didn't. */
export async function staffReleaseOrders(_: OrderFormState, data: FormData): Promise<OrderFormState> {
  const numbers = data.getAll("number").map(String);
  if (!numbers.length) return { error: "Select orders first." };
  try {
    const result = await fetchPalaceApi<{ released: string[]; failed: { number: string; reason: string }[] }>("/staff-api/orders/release",
      { method: "POST", body: JSON.stringify({ numbers, note: "" }) }, true);
    refresh();
    if (result.failed.length) return { error: `${result.released.length} released. Not released: ${result.failed.map((f) => `${f.number} (${f.reason})`).join("; ")}` };
    return { saved: `${result.released.length} order${result.released.length === 1 ? "" : "s"} released for packing.` };
  } catch (error) {
    return { error: error instanceof PalaceApiError ? error.message : "Palace could not release these orders." };
  }
}

/** A private staff note on the order. */
export async function staffAddOrderNote(_: OrderFormState, data: FormData): Promise<OrderFormState> {
  const number = String(data.get("number") ?? "");
  try {
    await fetchPalaceApi(`/staff-api/orders/${encodeURIComponent(number)}/notes`, { method: "POST", body: JSON.stringify({ body: String(data.get("body") ?? "") }) }, true);
  } catch (error) {
    return { error: error instanceof PalaceApiError ? error.message : "Palace could not save this note." };
  }
  refresh();
  return { saved: "Note added." };
}
