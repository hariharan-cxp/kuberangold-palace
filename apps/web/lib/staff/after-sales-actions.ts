"use server";

import { redirect } from "next/navigation";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";

export type AfterSalesFormState = { error?: string };

async function post(path: string, body?: unknown): Promise<AfterSalesFormState | null> {
  try {
    await fetchPalaceApi(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }, true);
    return null;
  } catch (error) {
    return { error: error instanceof PalaceApiError ? error.message : "Palace could not save this. Try again." };
  }
}

const returnPage = (reference: string, done: string) => `/staff/returns/${encodeURIComponent(reference)}?done=${done}`;

/** Approve, reject (with the reason the customer sees) or mark a return picked up. Needs returns.manage. */
export async function staffReturnStep(_: AfterSalesFormState, data: FormData): Promise<AfterSalesFormState> {
  const reference = String(data.get("reference") ?? "");
  const step = String(data.get("step") ?? "");
  if (!["approve", "reject", "picked-up"].includes(step)) return { error: "Unknown step." };
  const failed = await post(`/staff-api/returns/${encodeURIComponent(reference)}/${step}`, step === "reject" ? { reason: String(data.get("reason") ?? "") } : undefined);
  if (failed) return failed;
  redirect(returnPage(reference, step));
}

/** Receive and inspect: restock or write off each item; issues the credit note and starts the refund. */
export async function staffInspectReturn(_: AfterSalesFormState, data: FormData): Promise<AfterSalesFormState> {
  const reference = String(data.get("reference") ?? "");
  const lines = data.getAll("sku").map((sku) => ({ sku: String(sku), disposition: String(data.get("disposition-" + String(sku)) ?? ""),
    reason: String(data.get("reason-" + String(sku)) ?? "") }));
  const failed = await post(`/staff-api/returns/${encodeURIComponent(reference)}/inspect`, { lines });
  if (failed) return failed;
  redirect(returnPage(reference, "inspected"));
}

const refundsPage = (state: string, reference: string, done: string) => `/staff/refunds?state=${state}&query=${encodeURIComponent(reference)}&done=${done}`;

/** Retry a failed gateway or wallet refund with the same KP-REF. Needs refunds.issue. */
export async function staffRetryRefund(_: AfterSalesFormState, data: FormData): Promise<AfterSalesFormState> {
  const reference = String(data.get("reference") ?? "");
  const failed = await post(`/staff-api/refunds/${encodeURIComponent(reference)}/retry`);
  if (failed) return failed;
  redirect(refundsPage("done", reference, "retried"));
}

/** Record the bank transfer that refunded a Manual payment. */
export async function staffRecordBankTransfer(_: AfterSalesFormState, data: FormData): Promise<AfterSalesFormState> {
  const reference = String(data.get("reference") ?? "");
  const failed = await post(`/staff-api/refunds/${encodeURIComponent(reference)}/bank-transfer`,
    { utr: String(data.get("utr") ?? ""), paidOn: String(data.get("paidOn") ?? "") || null });
  if (failed) return failed;
  redirect(refundsPage("done", reference, "recorded"));
}

/** Refund what's left of a payment flagged Refund needed. */
export async function staffRefundLatePayment(_: AfterSalesFormState, data: FormData): Promise<AfterSalesFormState> {
  const payment = String(data.get("payment") ?? "");
  const failed = await post(`/staff-api/refunds/late-payments/${encodeURIComponent(payment)}`);
  if (failed) return failed;
  redirect(refundsPage("pending", payment, "created"));
}

/** Local test gateway only: make gateway refunds fail, to rehearse retries. */
export async function staffSetTestRefundFailure(data: FormData) {
  await post("/staff-api/refunds/test-gateway-mode", { failing: data.get("failing") === "true" });
  redirect("/staff/refunds?state=failed");
}
