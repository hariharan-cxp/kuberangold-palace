"use server";

import { redirect } from "next/navigation";
import { fetchAsCustomer } from "@/lib/account/customer-api";
import { PalaceApiError } from "@/lib/api/palace-api";
import type { OrderReturn } from "@/lib/order/types";

export type AfterSalesState = { error?: string };

/** Cancel before dispatch: the full amount goes back to the original payment method. */
export async function customerCancelOrder(_: AfterSalesState, data: FormData): Promise<AfterSalesState> {
  const number = String(data.get("number") ?? "");
  try {
    await fetchAsCustomer(`/customer-api/orders/${encodeURIComponent(number)}/cancel`,
      { method: "POST", body: JSON.stringify({ reason: String(data.get("reason") ?? "").trim() }) });
  } catch (error) {
    return { error: error instanceof PalaceApiError ? error.message : "We couldn't cancel the order. Try again." };
  }
  redirect(`/account/orders/${encodeURIComponent(number)}?cancelled=1`);
}

/** Ask to return some or all delivered items within 7 days. */
export async function customerRequestReturn(_: AfterSalesState, data: FormData): Promise<AfterSalesState> {
  const number = String(data.get("number") ?? "");
  const lines = data.getAll("sku").map((sku) => ({ sku: String(sku), quantity: Number(data.get("quantity-" + String(sku)) ?? 0) }))
    .filter((line) => line.quantity > 0);
  let created: OrderReturn;
  try {
    created = await fetchAsCustomer<OrderReturn>(`/customer-api/orders/${encodeURIComponent(number)}/returns`, { method: "POST",
      body: JSON.stringify({ lines, reason: String(data.get("reason") ?? ""), note: String(data.get("note") ?? "").trim() }) });
  } catch (error) {
    return { error: error instanceof PalaceApiError ? error.message : "We couldn't send your return request. Try again." };
  }
  redirect(`/account/orders/${encodeURIComponent(number)}?returned=${encodeURIComponent(created.reference)}`);
}
