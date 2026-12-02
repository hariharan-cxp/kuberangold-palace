"use client";

import Form from "next/form";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { useRef } from "react";
import { hrefWith, type ListParams } from "@/lib/staff/list";

export type Tab = { value: string; label: string; count?: number };
export type Filter = { param: string; label: string; options: { value: string; label: string }[] };

/** Status tabs with counts. The first tab's value is the default and is left out of the URL. */
export function Tabs({ tabs, param = "status", params, basePath, label }: { tabs: Tab[]; param?: string; params: ListParams; basePath: string; label: string }) {
  const current = (Array.isArray(params[param]) ? params[param]?.[0] : params[param]) || tabs[0]?.value || "";
  return <nav className="ws-tabs" aria-label={label}>
    {tabs.map((tab, index) => <Link key={tab.value} className="ws-tab" href={hrefWith(basePath, params, { [param]: index === 0 ? undefined : tab.value })}
      aria-current={current === tab.value ? "page" : undefined}>
      {tab.label}{tab.count !== undefined && <span className="ws-tab-count">{tab.count}</span>}
    </Link>)}
  </nav>;
}

/**
 * Search box and filter menus above a list. Choosing a filter applies it at once; search applies on Enter. Active filters show
 * as chips that can be removed one by one or all together.
 */
export function FilterBar({ basePath, params, search, filters = [], keep = [] }: {
  basePath: string; params: ListParams; search?: { param: string; placeholder: string; label?: string }; filters?: Filter[]; keep?: string[];
}) {
  const form = useRef<HTMLFormElement>(null);
  const get = (key: string) => { const v = params[key]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const chips = [
    ...(search && get(search.param) ? [{ key: search.param, label: `“${get(search.param)}”` }] : []),
    ...filters.filter((f) => get(f.param)).map((f) => ({ key: f.param, label: `${f.label}: ${f.options.find((o) => o.value === get(f.param))?.label ?? get(f.param)}` })),
  ];
  const clearAll = Object.fromEntries(chips.map((chip) => [chip.key, undefined]));
  return <>
    <Form ref={form} action={basePath} className="ws-filters" role="search" replace>
      {keep.filter((key) => get(key)).map((key) => <input key={key} type="hidden" name={key} value={get(key)} />)}
      {get("sort") && <><input type="hidden" name="sort" value={get("sort")} /><input type="hidden" name="dir" value={get("dir")} /></>}
      {search && <label className="ws-search">
        <span className="ws-visually-hidden">{search.label ?? "Search"}</span>
        <Search aria-hidden />
        <input type="search" name={search.param} defaultValue={get(search.param)} placeholder={search.placeholder} key={get(search.param)} autoComplete="off" />
      </label>}
      {filters.map((filter) => <label key={filter.param}>
        <span className="ws-visually-hidden">{filter.label}</span>
        <select name={filter.param} defaultValue={get(filter.param)} key={get(filter.param)} onChange={() => form.current?.requestSubmit()}>
          <option value="">{filter.label}: All</option>
          {filter.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>)}
      <button type="submit" hidden>Search</button>
    </Form>
    {chips.length > 0 && <div className="ws-chips" aria-label="Active filters">
      {chips.map((chip) => <Link key={chip.key} className="ws-chip" href={hrefWith(basePath, params, { [chip.key]: undefined })}
        aria-label={"Remove filter " + chip.label}>{chip.label}<X aria-hidden /></Link>)}
      <Link className="ws-link" href={hrefWith(basePath, params, clearAll)}>Clear all</Link>
    </div>}
  </>;
}
