"use server";

import { redirect } from "next/navigation";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";

export type ReviewFormState = { error?: string };
const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const failure = (error: unknown): ReviewFormState => ({ error: error instanceof PalaceApiError ? error.message : "Palace could not save this decision." });

export async function staffApproveManualPayment(_: ReviewFormState, data: FormData): Promise<ReviewFormState> {
  const reference = text(data, "reference");
  try {
    await fetchPalaceApi(`/staff-api/payments/${encodeURIComponent(reference)}/approve`,
      { method: "POST", body: JSON.stringify({ amountReceived: text(data, "amountReceived"), note: text(data, "note") }) }, true);
  } catch (error) {
    return failure(error);
  }
  redirect(`/staff/payments?payment=${encodeURIComponent(reference)}&decided=approved`);
}

export async function staffRejectManualPayment(_: ReviewFormState, data: FormData): Promise<ReviewFormState> {
  const reference = text(data, "reference");
  try {
    await fetchPalaceApi(`/staff-api/payments/${encodeURIComponent(reference)}/reject`,
      { method: "POST", body: JSON.stringify({ reason: text(data, "reason") }) }, true);
  } catch (error) {
    return failure(error);
  }
  redirect(`/staff/payments?payment=${encodeURIComponent(reference)}&decided=rejected`);
}

export async function staffSaveSettings(_: ReviewFormState, data: FormData): Promise<ReviewFormState> {
  const values: Record<string, string> = {};
  for (const [key, value] of data.entries()) if (key.startsWith("manual_payment.") || key.startsWith("seller.")) values[key] = String(value);
  values["manual_payment.enabled"] = data.get("manual_payment.enabled") === "on" ? "true" : "false";
  try {
    await fetchPalaceApi("/staff-api/settings", { method: "PUT", body: JSON.stringify({ values, reason: text(data, "reason") }) }, true);
  } catch (error) {
    return failure(error);
  }
  redirect("/staff/settings?saved=1");
}
