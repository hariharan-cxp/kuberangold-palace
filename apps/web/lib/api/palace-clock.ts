import { cache } from "react";
import { fetchPalaceApi } from "@/lib/api/palace-api";

/**
 * Now, in milliseconds, on the database's clock: the clock that wrote reserved_until, expires_at, delivered_at and the
 * other timestamps the pages compare against. Read once per request. Falls back to this server's clock if the API can't
 * answer, which only matters when the two clocks have drifted apart.
 */
export const palaceNow = cache(async (): Promise<number> => {
  try {
    const { now } = await fetchPalaceApi<{ now: string }>("/catalog/clock");
    const ms = new Date(now).getTime();
    return Number.isFinite(ms) ? ms : Date.now();
  } catch {
    return Date.now();
  }
});
