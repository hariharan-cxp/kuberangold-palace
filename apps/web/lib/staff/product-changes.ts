import type { Category, StaffProduct, StaffVariant } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format/currency";

/** One save in a product's history, as GET /catalog/staff/products/{slug}/history returns it (newest first). */
export type ProductHistoryEntry = {
  at: string; actor: string; actorName: string | null; note: string; previous: StaffProduct | null; resulting: StaffProduct;
};

const statusWords: Record<string, string> = { published: "Published", draft: "Draft", archived: "Archived" };
const metalWords: Record<string, string> = { gold: "Gold", silver: "Silver" };
const breakdown: [keyof StaffVariant["details"], string][] = [
  ["metalCharge", "metal value"], ["makingCharge", "making charges"], ["stoneCharge", "stone charges"], ["tax", "tax"],
];
const money = (value?: string) => value ? formatPrice(value) : "—";

/**
 * What one save changed, in plain lines such as "Price for size 12: ₹51,200 → ₹52,000". Stock is left out: it changes
 * through Stock, which keeps its own history.
 */
export function describeChanges(before: StaffProduct | null, after: StaffProduct, categoryName: (slug: string) => string): string[] {
  if (!before) {
    const sizes = after.variants.map((v) => v.details.size).join(", ");
    return [`${after.variants.length} size${after.variants.length === 1 ? "" : "s"}${sizes ? ` (${sizes})` : ""}, ${after.details.media.length} photo${after.details.media.length === 1 ? "" : "s"}, ${statusWords[after.status] ?? after.status}`];
  }
  const lines: string[] = [];
  const b = before.details, a = after.details;
  if (b.name !== a.name) lines.push(`Name: ${b.name} → ${a.name}`);
  if (before.category !== after.category) lines.push(`Category: ${categoryName(before.category)} → ${categoryName(after.category)}`);
  if (b.metal !== a.metal) lines.push(`Metal: ${metalWords[b.metal] ?? b.metal} → ${metalWords[a.metal] ?? a.metal}`);
  if (before.status !== after.status) lines.push(`Status: ${statusWords[before.status] ?? before.status} → ${statusWords[after.status] ?? after.status}`);
  if ((b.description ?? "") !== (a.description ?? "")) lines.push("Description edited");
  if (before.lowStockAt != null && after.lowStockAt != null && before.lowStockAt !== after.lowStockAt) lines.push(`Low stock alert: ${before.lowStockAt} → ${after.lowStockAt}`);

  const urls = (p: StaffProduct) => p.details.media.map((m) => m.url);
  const added = urls(after).filter((u) => !urls(before).includes(u)).length;
  const removed = urls(before).filter((u) => !urls(after).includes(u)).length;
  if (added) lines.push(`${added} photo${added === 1 ? "" : "s"} added`);
  if (removed) lines.push(`${removed} photo${removed === 1 ? "" : "s"} removed`);
  if (!added && !removed && urls(before).join() !== urls(after).join()) lines.push(urls(before)[0] !== urls(after)[0] ? "Main photo changed" : "Photos reordered");
  const altChanged = a.media.filter((m) => b.media.some((o) => o.url === m.url && o.alt !== m.alt)).length;
  if (altChanged) lines.push(`Alt text edited on ${altChanged} photo${altChanged === 1 ? "" : "s"}`);

  for (const v of after.variants) {
    const old = before.variants.find((o) => o.sku === v.sku);
    const label = `size ${v.details.size}`;
    if (!old) { lines.push(`Size ${v.details.size} added at ${money(v.price)} (${v.sku})`); continue; }
    if (Number(old.price) !== Number(v.price)) lines.push(`Price for ${label}: ${money(old.price)} → ${money(v.price)}`);
    if (old.details.size !== v.details.size) lines.push(`Size ${old.details.size} renamed to ${v.details.size} (${v.sku})`);
    if (old.details.weight !== v.details.weight) lines.push(`Weight for ${label}: ${old.details.weight} g → ${v.details.weight} g`);
    if (old.details.purity !== v.details.purity) lines.push(`Purity for ${label}: ${old.details.purity} → ${v.details.purity}`);
    const parts = breakdown.filter(([key]) => Number(old.details[key] ?? 0) !== Number(v.details[key] ?? 0));
    if (parts.length) lines.push(`Price breakdown for ${label}: ${parts.map(([key, word]) => `${word} ${money(old.details[key] as string | undefined)} → ${money(v.details[key] as string | undefined)}`).join(", ")}`);
  }
  if (!lines.length) lines.push("Saved with no changes");
  return lines;
}

/** One save in a category's history (GET /catalog/staff/categories/{slug}/history), newest first. */
export type CategoryHistoryEntry = {
  at: string; actor: string; actorName: string | null; note: string; previous: Category | null; resulting: Category;
};

/** What one category save changed: "Name: Nosepins → Nose Pins", "Display order: 3 → 5", "Photo changed", "Deactivated". */
export function describeCategoryChanges(before: Category | null, after: Category): string[] {
  if (!before) return [`${after.active === false ? "Inactive" : "Active"}${after.position ? `, display order ${after.position}` : ""}${after.image ? ", with a photo" : ""}`];
  const lines: string[] = [];
  if (before.name !== after.name) lines.push(`Name: ${before.name} → ${after.name}`);
  if ((before.position ?? null) !== (after.position ?? null)) lines.push(`Display order: ${before.position ?? "none"} → ${after.position ?? "none"}`);
  if ((before.image ?? null) !== (after.image ?? null)) lines.push(!before.image ? "Photo added" : !after.image ? "Photo removed" : "Photo changed");
  else if ((before.imageAlt ?? "") !== (after.imageAlt ?? "")) lines.push("Photo alt text edited");
  if ((before.active !== false) !== (after.active !== false)) lines.push(after.active === false ? "Deactivated" : "Activated");
  return lines.length ? lines : ["Saved with no changes"];
}

/** A history note in today's words: older saves were recorded as "Added category" and "Saved category". */
export const categoryNote = (entry: CategoryHistoryEntry) => entry.note === "Added category" ? "Category added"
  : entry.note === "Saved category" ? (describeCategoryChanges(entry.previous, entry.resulting).every((l) => l === "Activated" || l === "Deactivated")
    ? `Category ${describeCategoryChanges(entry.previous, entry.resulting)[0].toLowerCase()}` : "Category edited") : entry.note;
