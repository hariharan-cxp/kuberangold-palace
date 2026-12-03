import type { CustomerOrder, FulfilmentStatus, OrderStatus } from "@/lib/order/types";

export type StaffOrderRow = {
  number: string; status: OrderStatus; placedAt: string; customerReference: string; customerName?: string | null; customerMobile: string;
  amountPayable: string; itemCount: number; paymentMethod?: string | null; releasedAt?: string | null; refundNeeded: boolean;
  fulfilmentStatus?: FulfilmentStatus | null; delayed: boolean;
  /** The first item's photo; money, PIN, state and invoice number are for the CSV export. */
  image?: string | null; itemTotal?: string; deliveryFee?: string; taxTotal?: string; shipPin?: string | null; shipState?: string | null; invoiceNumber?: string | null;
};
/** A private staff note on an order. */
export type StaffOrderNote = { body: string; author: string; authorName?: string | null; createdAt: string };
export type StaffOrderDetail = {
  order: CustomerOrder;
  customer: { reference: string; name?: string | null; mobile: string };
  payments: { reference: string; method: string; status: string; amount: string; instrument?: string | null; failureReason?: string | null; createdAt: string;
    settledAt?: string | null; needsRefund: boolean; utr?: string | null; decision?: string | null; decidedBy?: string | null; decisionReason?: string | null;
    providerReference?: string | null }[];
  stock: { sku: string; change: number; stockAfter: number; kind: string; actor: string; createdAt: string }[];
  release?: { at: string; by: string; note?: string | null } | null;
  history: { type: string; detail: string; actor: string; createdAt: string }[];
  packing: { packedAt?: string | null; packedBy?: string | null; huids: Record<string, string[]> };
  shipmentEvents: { status: string; customerDetail: string; staffNote?: string | null; actor: string; createdAt: string }[];
  delayed: boolean;
  notes?: StaffOrderNote[];
};
