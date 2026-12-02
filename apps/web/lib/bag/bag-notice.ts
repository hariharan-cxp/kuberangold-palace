import type { BagLine } from "@/lib/bag/types";
import { formatPrice } from "@/lib/format/currency";

/** The shopper-facing explanation for a bag line whose price, stock or availability changed. */
export function bagLineNotice(line: BagLine): string | null {
  switch (line.status) {
    case "price_changed": return `Price updated from ${formatPrice(line.addedUnitPrice)} to ${formatPrice(line.unitPrice)}`;
    case "quantity_reduced": return `Only ${line.maxQuantity} left. Quantity updated.`;
    case "out_of_stock": return "Out of stock";
    case "unavailable": return "No longer available";
    default: return null;
  }
}
