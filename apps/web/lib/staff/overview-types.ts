import type { FulfilmentStatus, OrderStatus } from "@/lib/order/types";

/**
 * GET /staff-api/overview. A section is null when the member's role can't open its page, or when it failed to load; failed
 * sections are named in unavailable. Counts use the same filters as the lists they link to. "Today" is the India calendar day.
 */
export type OverviewSection = "orders" | "today" | "payments" | "returns" | "refunds" | "stock" | "receipts" | "catalog" | "activity" | "customers";
export type StaffOverview = {
  /** oldest: when the longest-waiting order in each stage started waiting; a stage with no orders is absent. */
  orders: { ready: number; pack: number; dispatch: number; problems: number; oldest: Partial<Record<"ready" | "pack" | "dispatch" | "problems", string>>; recent: OverviewOrder[] } | null;
  today: { ordersPlaced: number; paymentsConfirmed: number; amountConfirmed: string; ordersDelivered: number } | null;
  payments: { awaiting: number; oldest?: string | null } | null;
  returns: { requested: number; pickedUp: number; requestedOldest?: string | null; pickedUpOldest?: string | null } | null;
  refunds: { failed: number; needed: number; failedOldest?: string | null; neededOldest?: string | null } | null;
  /** out and low count sizes; outProducts and lowProducts the products they belong to (what the linked Stock list shows). */
  stock: { out: number; low: number; lowSkus: OverviewLowSku[]; outProducts?: number; lowProducts?: number } | null;
  /** KuberanGold link conflicts to resolve by hand (customers.view only). */
  customers?: { conflicts: number; conflictsOldest?: string | null } | null;
  receipts: OverviewReceipt[] | null;
  draftProducts: number | null;
  /** The latest 5 order events, or for stock-only roles the latest 5 stock movements. */
  activity: OverviewActivity[] | null;
  unavailable: OverviewSection[];
};
export type OverviewOrder = { number: string; status: OrderStatus; fulfilmentStatus?: FulfilmentStatus | null; placedAt: string; customerName?: string | null; amountPayable: string };
export type OverviewLowSku = { sku: string; productName: string; size?: string | null; purity?: string | null; weight?: string | null; stock: number; lowStockAt?: number };
export type OverviewReceipt = { reference: string; vendorName: string; receivedOn: string; createdAt: string; units: number };
export type OverviewActivity = { kind: "order" | "stock"; type: string; reference: string; name?: string | null; change?: number | null; reason?: string | null; actor: string; at: string };
