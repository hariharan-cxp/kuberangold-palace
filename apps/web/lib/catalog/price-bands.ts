// Price bands used by the shop filter, the menus and "Find Your Price". A design falls in a band by its lowest SKU price.
// The API counts designs per band with the same keys and limits (StorefrontSummaryService.priceBands).

export const priceBands = [
  { key: "under-15000", label: "Under ₹15,000", filter: "Under ₹15,000", min: 0, max: 15000 },
  { key: "15000-30000", label: "₹15,000 – ₹30,000", filter: "₹15,000 to under ₹30,000", min: 15000, max: 30000 },
  { key: "30000-up", label: "₹30,000 and above", filter: "₹30,000 and above", min: 30000, max: Infinity },
] as const;

export type PriceBandKey = (typeof priceBands)[number]["key"];

/** The bands that have designs; all bands when the counts aren't known (an older API or the built-in snapshot). */
export function bandsWithDesigns(counts: { key: string; products: number }[] | undefined) {
  return counts ? priceBands.filter((band) => counts.some((count) => count.key === band.key && count.products > 0)) : [...priceBands];
}
