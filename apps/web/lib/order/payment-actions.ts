"use server";

import { redirect } from "next/navigation";

import { fetchAsCustomer } from "@/lib/account/customer-api";
import { PalaceApiError } from "@/lib/api/palace-api";
import type { Payment, PaymentNextStep } from "@/lib/order/payment-types";

export type StartPaymentInput = {
  orderNumber: string; method: "upi" | "card" | "netbanking" | "wallet"; idempotencyKey: string;
  upiMode?: "qr" | "id"; upiId?: string; bank?: string;
  card?: { number: string; name: string; expiryMonth: number; expiryYear: number; cvv: string };
};
export type StartPaymentOutcome = { payment: Payment; next: PaymentNextStep } | { error: string; status?: number };

/**
 * Starts a payment attempt. Card details pass through to the gateway call and are not kept by the web app;
 * with a real gateway they are entered in the gateway's own fields instead.
 */
export async function customerStartPayment(input: StartPaymentInput): Promise<StartPaymentOutcome> {
  const { orderNumber, ...body } = input;
  try {
    return await fetchAsCustomer<{ payment: Payment; next: PaymentNextStep }>(`/customer-api/orders/${encodeURIComponent(orderNumber)}/payments`,
      { method: "POST", body: JSON.stringify(body) });
  } catch (error) {
    if (error instanceof PalaceApiError) return { error: error.message, status: error.status };
    return { error: "We couldn't start the payment. Try again." };
  }
}

export async function customerPaymentStatus(orderNumber: string, reference: string): Promise<Payment | null> {
  try {
    return await fetchAsCustomer<Payment>(`/customer-api/orders/${encodeURIComponent(orderNumber)}/payments/${encodeURIComponent(reference)}`);
  } catch {
    return null;
  }
}

export type ManualPaymentState = { error?: string };

/** Submits the UTR for a Manual payment; the order then waits for staff to check the bank statement. */
export async function customerSubmitManualPayment(_: ManualPaymentState, data: FormData): Promise<ManualPaymentState> {
  const orderNumber = String(data.get("orderNumber") ?? "");
  const value = (key: string) => String(data.get(key) ?? "").trim();
  try {
    await fetchAsCustomer(`/customer-api/orders/${encodeURIComponent(orderNumber)}/manual-payment`, { method: "POST", body: JSON.stringify({
      idempotencyKey: value("idempotencyKey"), utr: value("utr"), paidOn: value("paidOn") || null, amount: value("amount"), paidFrom: value("paidFrom"),
    }) });
  } catch (error) {
    return { error: error instanceof PalaceApiError ? error.message : "We couldn't submit your payment details. Try again." };
  }
  redirect(`/account/orders/${encodeURIComponent(orderNumber)}?submitted=1`);
}
