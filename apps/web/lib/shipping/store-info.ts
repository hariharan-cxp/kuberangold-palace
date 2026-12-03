import { cache } from "react";
import type { StoreInfo } from "@/lib/shipping/types";

const origin = process.env.PALACE_API_URL ?? "http://127.0.0.1:8081";

/**
 * The free-delivery amount and customer contact details from Staff → Settings. Never throws: when the API is off or older,
 * the storefront shows no contact details and charges each PIN code's fee, as before.
 */
export const storeInfo = cache(async (): Promise<StoreInfo> => {
  try {
    const response = await fetch(origin + "/catalog/store-info", { next: { revalidate: 60 } });
    return response.ok ? await response.json() as StoreInfo : {};
  } catch {
    return {};
  }
});
