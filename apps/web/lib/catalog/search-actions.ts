"use server";

import { fetchPalaceApi } from "@/lib/api/palace-api";
import type { PublicProduct } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format/currency";

export type SearchSuggestion = { slug: string; name: string; image?: string; alt: string; price: string };

/** Published products matching the query for the search overlay; with no query, the first few published products. */
export async function findSearchSuggestions(query: string): Promise<SearchSuggestion[]> {
  const q = query.trim().slice(0, 80);
  try {
    const products = await fetchPalaceApi<PublicProduct[]>("/catalog/products?" + new URLSearchParams({ q }));
    return products.slice(0, 6).map(({ slug, details, variants }) => {
      const prices = variants.map(({ price }) => Number(price));
      return {
        slug, name: details.name, image: details.media[0]?.url, alt: details.media[0]?.alt ?? "",
        price: prices.length ? formatPrice(String(Math.min(...prices))) : "Price on request",
      };
    });
  } catch {
    return [];
  }
}
