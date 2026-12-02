import { cookies } from "next/headers";
import { fetchPalaceApi } from "@/lib/api/palace-api";

// Server-only helpers for customer-scoped API calls. Cookies are httpOnly, so the browser never sees the tokens.
export const customerSessionCookie = "palace_customer";
export const guestBagCookie = "palace_bag";
export const deliveryPinCookie = "palace_pin";

const secure = () => process.env.PALACE_INSECURE_LOCAL_CUSTOMER_COOKIE !== "true" && process.env.NODE_ENV === "production";

export function cookieOptions(maxAgeDays: number) {
  return { httpOnly: true, secure: secure(), sameSite: "lax" as const, path: "/", maxAge: maxAgeDays * 86400 };
}

/** Calls the Palace API as the signed-in customer, and as the guest bag when one exists. */
export async function fetchAsCustomer<T>(path: string, init?: RequestInit): Promise<T> {
  const jar = await cookies();
  const headers = new Headers(init?.headers);
  const token = jar.get(customerSessionCookie)?.value;
  const guest = jar.get(guestBagCookie)?.value;
  if (token) headers.set("Authorization", "Bearer " + token);
  if (guest && !token) headers.set("X-Palace-Bag", guest);
  return fetchPalaceApi<T>(path, { ...init, headers });
}

export async function hasCustomerSession() {
  return Boolean((await cookies()).get(customerSessionCookie)?.value);
}

/** Only same-site relative paths are allowed as a post-sign-in destination. */
/** Where a shopper lands after signing in or up. */
export const afterSignIn = "/account/orders";

/**
 * The page to return to after sign-in: a shopping page the shopper came from (product, bag, checkout),
 * otherwise My Orders. The homepage counts as "nowhere in particular".
 */
export function safeNext(value: unknown) {
  const next = typeof value === "string" ? value : "";
  const safe = /^\/(?!\/)[\w\-/?=&.%]*$/.test(next) && !next.startsWith("/staff") && !next.startsWith("/account/sign")
    && !next.startsWith("/account/forgot");
  return safe && next !== "/" ? next : afterSignIn;
}
