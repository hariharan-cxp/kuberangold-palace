/** URL-driven lists: tab, search, filters, sort and page all live in the query string so lists can be shared and Back works. */
export type ListParams = Record<string, string | string[] | undefined>;
export const PAGE_SIZE = 25;

export const param = (params: ListParams, key: string) => {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
};

/** The current URL with some parameters changed. Any change other than the page resets to page 1. Empty values are dropped. */
export function hrefWith(base: string, params: ListParams, changes: Record<string, string | undefined>) {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const single = Array.isArray(value) ? value[0] : value;
    if (single) next.set(key, single);
  }
  if (!("page" in changes)) next.delete("page");
  for (const [key, value] of Object.entries(changes)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  const query = next.toString();
  return query ? `${base}?${query}` : base;
}

export function matches(query: string, ...values: (string | null | undefined)[]) {
  const needle = query.trim().toLowerCase();
  return !needle || values.some((value) => value?.toLowerCase().includes(needle));
}

export type Sorter<T> = (row: T) => string | number;

export function sortRows<T>(rows: T[], params: ListParams, sorters: Record<string, Sorter<T>>) {
  const key = param(params, "sort");
  const sorter = sorters[key];
  if (!sorter) return rows;
  const direction = param(params, "dir") === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const x = sorter(a), y = sorter(b);
    return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "en-IN", { numeric: true })) * direction;
  });
}

export function pageOf<T>(rows: T[], params: ListParams) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number(param(params, "page")) || 1));
  const start = (page - 1) * PAGE_SIZE;
  return { rows: rows.slice(start, start + PAGE_SIZE), page, pages, total: rows.length, from: rows.length ? start + 1 : 0, to: Math.min(rows.length, start + PAGE_SIZE) };
}

/** Only same-site staff paths are accepted as a place to return to after an action. */
export const safeStaffPath = (value: FormDataEntryValue | null, fallback: string) => {
  const path = String(value ?? "");
  return path.startsWith("/staff") && !path.startsWith("//") ? path : fallback;
};

export const indiaToday = (offsetDays = 0) => new Date(Date.now() + offsetDays * 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
