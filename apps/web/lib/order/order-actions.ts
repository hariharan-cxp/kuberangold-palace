"use server";

import { redirect } from "next/navigation";
import { fetchAsCustomer } from "@/lib/account/customer-api";
import { PalaceApiError } from "@/lib/api/palace-api";
import type { CustomerOrder } from "@/lib/order/types";

export type PlaceOrderState = { error?: string };

/**
 * Places the order for the quote on the checkout page and reserves its items. An out-of-date quote goes back to
 * checkout, which shows what changed; repeating the request returns the same order, so a double click is harmless.
 */
export async function customerPlaceOrder(_: PlaceOrderState, data: FormData): Promise<PlaceOrderState> {
  const quoteId = String(data.get("quoteId") ?? "");
  const same = data.get("billingSameAsShipping") === "on";
  const billingAddressId = String(data.get("billingAddressId") ?? "");
  if (!same && !billingAddressId) return { error: "Choose a billing address, or tick Same as shipping address." };
  let order: CustomerOrder;
  try {
    order = await fetchAsCustomer<CustomerOrder>("/customer-api/orders", {
      method: "POST", body: JSON.stringify({ quoteId, billingSameAsShipping: same, billingAddressId: same ? null : billingAddressId }),
    });
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401) redirect("/account/sign-in?next=/checkout");
    if (error instanceof PalaceApiError && error.status === 409 && (error.data as { stale?: boolean } | null)?.stale) redirect("/checkout?quote=" + quoteId);
    return { error: error instanceof PalaceApiError ? error.message : "We couldn't place your order. Try again." };
  }
  redirect("/checkout/pay/" + order.number);
}
