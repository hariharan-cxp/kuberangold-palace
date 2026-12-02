"use server";

import { refresh } from "next/cache";
import { fetchAsCustomer, hasCustomerSession } from "@/lib/account/customer-api";
import { PalaceApiError } from "@/lib/api/palace-api";

/** The signed-in customer's wishlisted product slugs, or null when signed out. */
export async function customerWishlistSlugs(): Promise<string[] | null> {
  if (!(await hasCustomerSession())) return null;
  try {
    return await fetchAsCustomer<string[]>("/customer-api/wishlist/slugs");
  } catch {
    return null;
  }
}

export async function customerSetWishlisted(slug: string, wishlisted: boolean): Promise<{ ok: boolean; signIn?: boolean; error?: string }> {
  if (!(await hasCustomerSession())) return { ok: false, signIn: true };
  try {
    await fetchAsCustomer("/customer-api/wishlist/" + encodeURIComponent(slug), { method: wishlisted ? "PUT" : "DELETE" });
    return { ok: true };
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401) return { ok: false, signIn: true };
    return { ok: false, error: error instanceof PalaceApiError ? error.message : "Couldn't update your wishlist." };
  }
}

export async function customerRemoveFromWishlist(data: FormData) {
  await customerSetWishlisted(String(data.get("slug") ?? ""), false);
  refresh();
}
