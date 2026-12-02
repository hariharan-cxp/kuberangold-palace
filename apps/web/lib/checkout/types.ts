import type { CustomerAddress } from "@/lib/account/types";

export type CheckoutQuote = {
  id: string; version: number; address: CustomerAddress;
  lines: { sku: string; productSlug: string; name: string; size: string; unitPrice: string; quantity: number; lineTotal: string }[];
  itemTotal: string; deliveryFee: string; taxTotal: string; pricesIncludeTax: boolean; amountPayable: string;
  expiresAt: string; changes: string[];
};
export type QuoteCheck = { quote: CheckoutQuote; stale: boolean; reasons: string[] };
