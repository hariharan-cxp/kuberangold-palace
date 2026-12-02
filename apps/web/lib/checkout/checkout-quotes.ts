import { fetchAsCustomer } from "@/lib/account/customer-api";
import { PalaceApiError } from "@/lib/api/palace-api";
import type { CheckoutQuote, QuoteCheck } from "@/lib/checkout/types";

// Server-only quote calls for the checkout page. Errors carry the API's customer-facing message.
export type QuoteOutcome = { quote: CheckoutQuote } | { error: string; status: number };

export async function createQuote(addressId: string, previousQuoteId?: string): Promise<QuoteOutcome> {
  try {
    const quote = await fetchAsCustomer<CheckoutQuote>("/customer-api/checkout/quotes", {
      method: "POST", body: JSON.stringify({ addressId, previousQuoteId: previousQuoteId ?? null }),
    });
    return { quote };
  } catch (error) {
    if (error instanceof PalaceApiError) return { error: error.message, status: error.status };
    return { error: "We couldn't prepare your total. Try again.", status: 503 };
  }
}

/** Rechecks a quote; null when it is missing or belongs to someone else. */
export async function checkQuote(id: string): Promise<QuoteCheck | null> {
  try {
    return await fetchAsCustomer<QuoteCheck>("/customer-api/checkout/quotes/" + encodeURIComponent(id));
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 409 && error.data) return error.data as QuoteCheck;
    if (error instanceof PalaceApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}
