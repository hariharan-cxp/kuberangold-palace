export type BagLineStatus = "ok" | "price_changed" | "quantity_reduced" | "out_of_stock" | "unavailable";
export type BagLine = {
  sku: string; productSlug: string; name: string; size: string; image?: string; imageAlt?: string;
  unitPrice: string; addedUnitPrice: string; quantity: number; maxQuantity: number; lineTotal: string; status: BagLineStatus;
};
export type BagView = { lines: BagLine[]; count: number; itemTotal: string; checkoutReady: boolean; guestToken?: string };
export const emptyBag: BagView = { lines: [], count: 0, itemTotal: "0.00", checkoutReady: false };
