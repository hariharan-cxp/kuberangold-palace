"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { cookieOptions, customerSessionCookie, fetchAsCustomer, guestBagCookie } from "@/lib/account/customer-api";
import { PalaceApiError } from "@/lib/api/palace-api";
import { maskMobile } from "@/lib/account/mask-mobile";
import type { CustomerAccount } from "@/lib/account/types";
import { emptyBag, type BagView } from "@/lib/bag/types";

export type BagResult = { bag: BagView; error?: string };

async function rememberGuest(bag: BagView) {
  const jar = await cookies();
  if (bag.guestToken && !jar.get(customerSessionCookie)?.value) jar.set(guestBagCookie, bag.guestToken, cookieOptions(30));
  return { ...bag, guestToken: undefined };
}

export async function loadBag(): Promise<BagView> {
  try {
    return await fetchAsCustomer<BagView>("/bag-api/bag");
  } catch {
    return emptyBag;
  }
}

/** Adds one of the selected SKU (or the given quantity), clamped to stock and the line limit. */
export async function addToBag(sku: string, quantity = 1): Promise<BagResult> {
  try {
    const bag = await fetchAsCustomer<BagView>("/bag-api/bag/lines/" + encodeURIComponent(sku), {
      method: "PUT", body: JSON.stringify({ quantity, add: true }),
    });
    return { bag: await rememberGuest(bag) };
  } catch (error) {
    return { bag: await loadBag(), error: error instanceof PalaceApiError ? error.message : "Couldn't add this to your bag." };
  }
}

export async function setBagQuantity(sku: string, quantity: number): Promise<BagResult> {
  try {
    const bag = await fetchAsCustomer<BagView>("/bag-api/bag/lines/" + encodeURIComponent(sku), {
      method: "PUT", body: JSON.stringify({ quantity, add: false }),
    });
    refresh();
    return { bag };
  } catch (error) {
    return { bag: await loadBag(), error: error instanceof PalaceApiError ? error.message : "Couldn't update quantity." };
  }
}

export async function removeFromBag(sku: string): Promise<BagResult> {
  try {
    const bag = await fetchAsCustomer<BagView>("/bag-api/bag/lines/" + encodeURIComponent(sku), { method: "DELETE" });
    refresh();
    return { bag };
  } catch (error) {
    return { bag: await loadBag(), error: error instanceof PalaceApiError ? error.message : "Couldn't remove this item." };
  }
}

export type HeaderState = { bag: number; wishlist: number | null; greeting: string | null };

/**
 * Header badge counts and the account greeting. Wishlist and greeting are null when signed out,
 * so the badge hides and the account panel offers sign-in instead.
 */
export async function headerCounts(): Promise<HeaderState> {
  const signedIn = Boolean((await cookies()).get(customerSessionCookie)?.value);
  if (signedIn) {
    try {
      const account = await fetchAsCustomer<CustomerAccount>("/customer-api/account");
      return { bag: account.counts.bag, wishlist: account.counts.wishlist, greeting: account.name?.split(" ")[0] ?? maskMobile(account.mobile) };
    } catch {
      // An expired session falls through to the guest view.
    }
  }
  return { bag: (await loadBag()).count, wishlist: null, greeting: null };
}
