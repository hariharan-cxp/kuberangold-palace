import { fetchPageData } from "@/lib/api/palace-api";
import type { DeliveryPin } from "@/lib/shipping/types";

/** The PIN code a staff URL names: "all" is the * rule. */
export async function findStaffPin(slug: string) {
  const pin = slug === "all" ? "*" : decodeURIComponent(slug);
  const pins = await fetchPageData<DeliveryPin[]>("/shipping/staff/pins?query=&status=", true);
  return pins.find((p) => p.pin === pin);
}
