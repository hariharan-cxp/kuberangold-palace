import type { StockMovementKind } from "@/lib/stock/types";

export const movementLabels: Record<StockMovementKind, string> = {
  opening: "Opening stock", receipt: "Stock receipt", adjustment: "Adjustment", reserve: "Reserved for order", release: "Reservation released", sale: "Sold",
  cancel_restock: "Restocked: order cancelled", return_restock: "Restocked: returned",
};
export const when = (value: string) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
export const day = (value: string) => new Date(value + (value.length === 10 ? "T00:00:00+05:30" : "")).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
export const signed = (n: number) => (n > 0 ? "+" : "") + n;
