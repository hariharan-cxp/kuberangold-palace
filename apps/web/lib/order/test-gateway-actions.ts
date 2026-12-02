"use server";

import { redirect } from "next/navigation";
import { fetchAsCustomer } from "@/lib/account/customer-api";
import { PalaceApiError } from "@/lib/api/palace-api";

/** Approve or decline on the local test gateway's page, then return to the order's payment page. */
export async function customerTestGatewayDecision(data: FormData) {
  const reference = String(data.get("reference") ?? "");
  const orderNumber = String(data.get("orderNumber") ?? "");
  const outcome = data.get("outcome") === "success" ? "success" : "failure";
  try {
    await fetchAsCustomer(`/payments-api/test-gateway/payments/${encodeURIComponent(reference)}/simulate`, { method: "POST", body: JSON.stringify({ outcome }) });
  } catch (error) {
    if (!(error instanceof PalaceApiError) || error.status >= 500) throw error;
  }
  redirect(`/checkout/pay/${encodeURIComponent(orderNumber)}?payment=${encodeURIComponent(reference)}`);
}
