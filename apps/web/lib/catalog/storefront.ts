import { cache } from "react";
import { catalogSnapshot, categoryPhotos } from "@/content/catalog-snapshot";
import { storefrontImage } from "@/content/home-merchandising";
import { CatalogUnavailableError, fetchCatalog } from "@/lib/catalog/saved-catalog";
import type { StorefrontCategory, StorefrontSummary } from "@/lib/catalog/types";

/** live: from the API now. saved: the API is off, last good copy. snapshot: the API is off and nothing was saved yet. */
export type CatalogSource = "live" | "saved" | "snapshot";

/** The header and homepage catalog, fetched once per request and never throwing when the API is off. */
export const storefrontSummary = cache(async (): Promise<{ summary: StorefrontSummary; source: CatalogSource }> => {
  try {
    const { data, saved } = await fetchCatalog<StorefrontSummary>("/catalog/storefront");
    return { summary: data, source: saved ? "saved" : "live" };
  } catch (error) {
    if (error instanceof CatalogUnavailableError) return { summary: catalogSnapshot, source: "snapshot" };
    // The API answered with an error (for example an older API without this endpoint, or mid-deploy): browse with the
    // snapshot rather than failing the page. A one-line warning, not an error, since the page is handled.
    console.warn("Storefront summary unavailable, using the built-in snapshot:", error instanceof Error ? error.message : String(error));
    return { summary: catalogSnapshot, source: "snapshot" };
  }
});

export const metalNames: Record<string, string> = { gold: "Gold", silver: "Silver" };

/** A category's photo: its newest product's photo, else the stock photo for that category, else a general one. */
export function categoryImage(category: StorefrontCategory): { url: string; alt: string } {
  if (category.cover) return { url: category.cover.url, alt: category.cover.alt };
  return { url: storefrontImage(categoryPhotos[category.slug] ?? "ring-classic-solitaire"), alt: "" };
}

export const categoryHref = (slug: string, metal?: string) =>
  "/shop?" + new URLSearchParams(metal ? { metal, category: slug } : { category: slug });

/**
 * Where a homepage photo section should point: its category when that category has products, otherwise all jewellery.
 * The action label follows the destination so a button never promises something the page doesn't have.
 */
export function resolveLink(summary: StorefrontSummary, category: string, action: string) {
  const found = summary.categories.find((item) => item.slug === category);
  return found ? { href: categoryHref(found.slug), action } : { href: "/shop", action: "Shop all jewellery" };
}
