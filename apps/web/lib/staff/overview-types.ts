import type { FulfilmentStatus, OrderStatus } from "@/lib/order/types";

/**
 * GET /staff-api/overview. A section is null when the member's role can't open its page, or when it failed to load; failed
 * sections are named in unavailable. Counts use the same filters as the lists they link to. "Today" is the India calendar day.
 */
export type OverviewSection = "orders" | "today" | "payments" | "returns" | "refunds" | "stock" | "receipts" | "catalog";
export type StaffOverview = {
  orders: { ready: number; pack: number; dispatch: number; problems: number; recent: OverviewOrder[] } | null;
  today: { ordersPlaced: number; paymentsConfirmed: number; amountConfirmed: string; ordersDelivered: number } | null;
  paymentsToVerify: number | null;
  returns: { requested: number; pickedUp: number } | null;
  refunds: { failed: number; needed: number } | null;
  stock: { out: number; low: number; lowSkus: OverviewLowSku[] } | null;
  receipts: OverviewReceipt[] | null;
  draftProducts: number | null;
  unavailable: OverviewSection[];
};
export type OverviewOrder = { number: string; status: OrderStatus; fulfilmentStatus?: FulfilmentStatus | null; placedAt: string; customerName?: string | null; amountPayable: string };
export type OverviewLowSku = { sku: string; productName: string; size?: string | null; purity?: string | null; weight?: string | null; stock: number };
export type OverviewReceipt = { reference: string; vendorName: string; receivedOn: string; createdAt: string; units: number };
