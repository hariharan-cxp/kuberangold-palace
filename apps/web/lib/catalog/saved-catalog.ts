import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";

/**
 * Catalog reads that keep the storefront browsable when the Palace API is off.
 *
 * Every successful read is remembered in this web server's memory. When the API can't be reached (or takes longer than
 * three seconds), the last good copy is served instead and `saved` is true. Real API answers such as 404 are never
 * replaced by a saved copy. Prices shown from a saved copy are re-checked by the API at checkout.
 */
const TIMEOUT_MS = 3000;
const MAX_ENTRIES = 400;

type Saved = Map<string, unknown>;
const globalStore = globalThis as typeof globalThis & { palaceSavedCatalog?: Saved };
const saved: Saved = (globalStore.palaceSavedCatalog ??= new Map());

/** Thrown when the API is unreachable and nothing was saved for this request yet. */
export class CatalogUnavailableError extends Error {
  constructor() {
    super("The jewellery catalog is unavailable for a moment.");
  }
}

export async function fetchCatalog<T>(path: string): Promise<{ data: T; saved: boolean }> {
  try {
    const data = await fetchPalaceApi<T>(path, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    saved.delete(path);
    saved.set(path, data);
    if (saved.size > MAX_ENTRIES) saved.delete(saved.keys().next().value!);
    return { data, saved: false };
  } catch (error) {
    if (!(error instanceof PalaceApiError) || error.status !== 503) throw error;
    if (saved.has(path)) return { data: saved.get(path) as T, saved: true };
    throw new CatalogUnavailableError();
  }
}
