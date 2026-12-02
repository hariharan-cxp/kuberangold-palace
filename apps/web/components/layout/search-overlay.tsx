"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { useTypingPlaceholder } from "@/components/layout/use-typing-placeholder";
import { findSearchSuggestions, type SearchSuggestion } from "@/lib/catalog/search-actions";

// Full-width search panel opened from the header: trending categories and live product suggestions.
/** categories: the catalog's categories (from the header), shown as "Trending categories". */
export function SearchOverlay({ categories }: { categories: { name: string; href: string; image: string }[] }) {
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchSuggestion[] | null>(null);
  const placeholder = useTypingPlaceholder(useCallback(() => Boolean(input.current?.value), []));

  const load = useCallback((value: string) => {
    const id = ++request.current;
    findSearchSuggestions(value).then((found) => { if (id === request.current) setResults(found); });
  }, []);

  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const toggle = (event: Event) => {
      if ((event as ToggleEvent).newState !== "open") return;
      input.current?.focus();
      if (results === null) load("");
    };
    element.addEventListener("toggle", toggle);
    return () => element.removeEventListener("toggle", toggle);
  }, [load, results]);

  useEffect(() => {
    if (results === null && !query) return;
    const timer = window.setTimeout(() => load(query), 250);
    return () => window.clearTimeout(timer);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => panel.current?.hidePopover();
  const term = query.trim();

  return (
    <div id="sf-search-overlay" popover="auto" className="sf-search-overlay" ref={panel} role="dialog" aria-label="Search jewellery">
      <div className="sf-search-overlay-inner">
        <form className="sf-search-box" role="search" action="/shop" onSubmit={close}>
          <label className="visually-hidden" htmlFor="sf-search-overlay-input">Search jewellery</label>
          <input ref={input} id="sf-search-overlay-input" name="q" type="search" value={query} placeholder={placeholder}
            onChange={(event) => setQuery(event.target.value)} maxLength={80} autoComplete="off" required />
          <button type="submit" aria-label="Search"><Icon name="search" size={22} /></button>
        </form>
        <div className="sf-search-panel">
          <section aria-labelledby="sf-search-trending">
            <h2 id="sf-search-trending"><Icon name="gem" size={16} />Trending categories</h2>
            <ul className="sf-search-trending">
              {categories.slice(0, 6).map((category) => (
                <li key={category.href}>
                  <Link href={category.href} onClick={close}>
                    <img src={category.image} alt="" width={84} height={84} loading="lazy" />
                    <span>{category.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="sf-search-products" aria-live="polite">
            <h2 id="sf-search-products"><Icon name="search" size={16} />{term ? `Designs matching “${term}”` : "Popular products"}</h2>
            {results === null ? <p className="sf-search-note">Loading…</p>
              : results.length === 0 ? <p className="sf-search-note">No suggestions{term ? ". Press Enter to search all jewellery." : "."}</p>
              : <ul className="sf-search-results">
                  {results.map((item) => (
                    <li key={item.slug}>
                      <Link href={"/shop/" + item.slug} onClick={close}>
                        {item.image ? <img src={item.image} alt="" /> : <span className="sf-search-noimage"><Icon name="gem" size={20} /></span>}
                        <span><strong>{item.name}</strong><span>From {item.price}</span></span>
                      </Link>
                    </li>
                  ))}
                </ul>}
          </section>
        </div>
      </div>
      <button type="button" className="sf-icon-button sf-search-close" popoverTarget="sf-search-overlay" popoverTargetAction="hide" aria-label="Close search">
        <Icon name="close" size={26} />
      </button>
    </div>
  );
}
