"use server";

import { cookies } from "next/headers";
import { cookieOptions, deliveryPinCookie } from "@/lib/account/customer-api";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";
import type { DeliveryCheck } from "@/lib/shipping/types";

export type DeliveryResult = { check?: DeliveryCheck; error?: string };

/** One serviceability answer for product pages, the bag and address forms. Remembers the last valid PIN. */
export async function checkDelivery(rawPin: string, remember = true): Promise<DeliveryResult> {
  const pin = rawPin.trim();
  if (!/^[1-9][0-9]{5}$/.test(pin)) return { error: "Enter a valid 6-digit PIN code." };
  try {
    const check = await fetchPalaceApi<DeliveryCheck>("/catalog/delivery/" + pin);
    if (remember) (await cookies()).set(deliveryPinCookie, pin, cookieOptions(90));
    return { check };
  } catch (error) {
    return { error: error instanceof PalaceApiError && error.status === 400 ? error.message : "Couldn't check delivery right now." };
  }
}

export async function rememberedPin(): Promise<string | null> {
  const pin = (await cookies()).get(deliveryPinCookie)?.value;
  return pin && /^[1-9][0-9]{5}$/.test(pin) ? pin : null;
}
