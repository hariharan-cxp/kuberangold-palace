export type Vendor = {
  id: string; reference: string; name: string; gstin?: string | null; contactPerson?: string | null; phone?: string | null;
  email?: string | null; city?: string | null; notes: string; active: boolean; version: number; receiptCount: number;
  updatedBy?: string | null; updatedAt: string;
};
export type VendorEvent = { type: "created" | "updated" | "deactivated" | "reactivated"; staffEmail: string; createdAt: string };
/** image: the product's main photo. lowStockAt: Low at or below it. lastUnitCost: from the latest receipt with a cost (only for staff who see costs). */
export type StockLevel = {
  sku: string; productSlug: string; productName: string; size?: string | null; productStatus: string; stock: number; lastMovementAt?: string | null;
  image?: string | null; lowStockAt?: number; lastUnitCost?: string | null;
};
export type StockMovementKind = "opening" | "receipt" | "adjustment" | "reserve" | "release" | "sale" | "cancel_restock" | "return_restock";
export type StockMovement = { id: number; sku: string; change: number; stockAfter: number; kind: StockMovementKind; reference?: string | null; reason: string; actor: string; createdAt: string; actorName?: string | null };
export type StockReceiptSummary = {
  reference: string; vendorReference: string; vendorName: string; supplierReference: string; receivedOn: string;
  lineCount: number; totalQuantity: number; createdBy: string; createdAt: string; createdByName?: string | null;
};
export type StockReceipt = {
  reference: string; vendorReference: string; vendorName: string; supplierReference: string; receivedOn: string; notes: string;
  totalQuantity: number; totalCost?: string | null; createdBy: string; createdAt: string; createdByName?: string | null;
  lines: { sku: string; productName: string; size?: string | null; quantity: number; unitCost?: string | null }[];
};
