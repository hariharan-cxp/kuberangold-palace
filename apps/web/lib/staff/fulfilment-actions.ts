"use server";

import { redirect } from "next/navigation";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";

export type FulfilmentFormState = { error?: string };

const page = (number: string, done: string) => `/staff/orders/${encodeURIComponent(number)}?done=${done}`;

async function post(number: string, step: string, body: unknown): Promise<FulfilmentFormState | null> {
  try {
    await fetchPalaceApi(`/staff-api/orders/${encodeURIComponent(number)}/${step}`, { method: "POST", body: JSON.stringify(body) }, true);
    return null;
  } catch (error) {
    return { error: error instanceof PalaceApiError ? error.message : "Palace could not save this. Try again." };
  }
}

/** Pack checklist: every box ticked, HUIDs per piece (optional in the prototype). Needs orders.fulfil. */
export async function staffPackOrder(_: FulfilmentFormState, data: FormData): Promise<FulfilmentFormState> {
  const number = String(data.get("number") ?? "");
  const lines = data.getAll("sku").map((sku) => ({ sku: String(sku), huids: data.getAll("huid-" + String(sku)).map(String) }));
  const failed = await post(number, "pack", { lines, itemsMatch: data.get("itemsMatch") === "on", hallmarkChecked: data.get("hallmarkChecked") === "on",
    packagingSealed: data.get("packagingSealed") === "on" });
  if (failed) return failed;
  redirect(page(number, "packed"));
}

/** Dispatch with carrier, AWB, tracking link and expected date. Issues the tax invoice. */
export async function staffDispatchOrder(_: FulfilmentFormState, data: FormData): Promise<FulfilmentFormState> {
  const number = String(data.get("number") ?? "");
  const failed = await post(number, "dispatch", { carrier: String(data.get("carrier") ?? ""), trackingNumber: String(data.get("trackingNumber") ?? ""),
    trackingUrl: String(data.get("trackingUrl") ?? ""), expectedBy: String(data.get("expectedBy") ?? "") || null, note: String(data.get("note") ?? "") });
  if (failed) return failed;
  redirect(page(number, "dispatched"));
}

export async function staffUpdateDelivery(_: FulfilmentFormState, data: FormData): Promise<FulfilmentFormState> {
  const number = String(data.get("number") ?? "");
  const failed = await post(number, "delivery", { status: String(data.get("status") ?? ""), customerDetail: String(data.get("customerDetail") ?? ""),
    note: String(data.get("note") ?? "") });
  if (failed) return failed;
  redirect(page(number, "updated"));
}

/** Cancel before dispatch with a reason: stock back, full refund to the original method. Needs orders.cancel. */
export async function staffCancelOrder(_: FulfilmentFormState, data: FormData): Promise<FulfilmentFormState> {
  const number = String(data.get("number") ?? "");
  const failed = await post(number, "cancel", { reason: String(data.get("reason") ?? "") });
  if (failed) return failed;
  redirect(page(number, "cancelled"));
}
