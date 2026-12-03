"use client";

import { ArrowDown, ArrowUp, Check, GripVertical, ImageOff, Search, Trash2, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { StatusBadge } from "@/components/workspace/status-badge";
import type { Category, StaffProduct } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format/currency";
import { productStatus } from "@/lib/staff/status";

/**
 * A collection's products: a search box with a dropdown of matching products (photo, category, price, status) to pick from,
 * and the chosen products below in storefront order, reordered by dragging or with the arrow buttons. Picking keeps the
 * dropdown open, so several products can be added in a row; a picked product shows a tick and picking it again removes it.
 * Sent with the form as one hidden "products" field, one slug per line.
 */
export function CollectionProducts({ products, categories, initial }: { products: StaffProduct[]; categories: Category[]; initial: string[] }) {
  const [chosen, setChosen] = useState<string[]>(initial);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const bySlug = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products]);
  const categoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug;
  const lowest = (p: StaffProduct) => p.variants.length ? Math.min(...p.variants.map((v) => Number(v.price))) : null;

  // Matches on name, category or web address; published products first, then by name. At most 50 at a time.
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const fits = (p: StaffProduct) => words.every((w) => `${p.details.name} ${categoryName(p.category)} ${p.slug}`.toLowerCase().includes(w));
  // How many match in every category: offered when the category filter hides them all.
  const elsewhere = category ? products.filter(fits).length : 0;
  const matches = useMemo(() => {
    return products
      .filter((p) => !category || p.category === category)
      .filter(fits)
      .sort((a, b) => Number(b.status === "published") - Number(a.status === "published") || a.details.name.localeCompare(b.details.name))
      .slice(0, 50);
  }, [products, query, category]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setActive(0), [query, category]);
  // Opens upward when the space below the search box is less than the list needs (and there is more room above).
  const [upward, setUpward] = useState(false);
  useEffect(() => {
    if (!open || !box.current) return;
    const place = () => { const r = box.current!.getBoundingClientRect(); const below = window.innerHeight - r.bottom - 80; setUpward(below < 360 && r.top > below); };
    place();
    window.addEventListener("scroll", place, true); window.addEventListener("resize", place);
    return () => { window.removeEventListener("scroll", place, true); window.removeEventListener("resize", place); };
  }, [open]);
  // Clicking anywhere outside the search box closes the dropdown.
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const toggle = (slug: string) => setChosen((list) => list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug]);
  const move = (slug: string, to: number) => setChosen((list) => {
    const from = list.indexOf(slug);
    if (from < 0 || to < 0 || to >= list.length) return list;
    const next = [...list];
    next.splice(to, 0, next.splice(from, 1)[0]);
    return next;
  });
  const usedCategories = categories.filter((c) => products.some((p) => p.category === c.slug));
  const hidden = chosen.filter((slug) => bySlug.get(slug)?.status !== "published").length;

  return <div className="ws-coll-products">
    <input type="hidden" name="products" value={chosen.join("\n")} />

    <div ref={box} className="ws-combo">
      <label className="ws-field ws-combo-category"><span className="ws-label">Category</span>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setOpen(true); input.current?.focus(); }}>
          <option value="">All categories</option>
          {usedCategories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select></label>
      {/* The search box and its results: the list opens below it, or above it when the page has no room below. */}
      <div className="ws-combo-anchor">
      <div className="ws-combo-bar">
        <label className="ws-combo-search">
          <Search aria-hidden />
          <input ref={input} type="search" role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
            aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined} aria-label="Search products to add"
            placeholder="Search products by name or category…" value={query} autoComplete="off"
            onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, matches.length - 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
              else if (e.key === "Enter") { e.preventDefault(); if (open && matches[active]) toggle(matches[active].slug); }
              else if (e.key === "Escape") { if (query) setQuery(""); else setOpen(false); }
            }} />
          {query && <button type="button" className="ws-combo-clear" aria-label="Clear search" onClick={() => { setQuery(""); input.current?.focus(); }}><X aria-hidden /></button>}
        </label>
      </div>

      {open && <div className={"ws-combo-panel" + (upward ? " is-up" : "")}>
        <div className="ws-combo-head"><span>{matches.length === 50 ? "First 50 matches" : `${matches.length} product${matches.length === 1 ? "" : "s"}`}
          {category && <> in {categoryName(category)} · <button type="button" className="ws-link ws-combo-all" onClick={() => { setCategory(""); input.current?.focus(); }}>All categories</button></>}</span>
          <span>{chosen.length} in this collection</span></div>
        {matches.length === 0 ? <p className="ws-combo-empty">{category && elsewhere
          ? <>Nothing in {categoryName(category)} matches “{query.trim()}”. <button type="button" className="ws-link ws-combo-all" onClick={() => { setCategory(""); input.current?.focus(); }}>
              Show {elsewhere} match{elsewhere === 1 ? "" : "es"} in all categories</button></>
          : "No products match. Try another name or category."}</p>
          : <ul id={listId} role="listbox" aria-multiselectable className="ws-combo-list">
            {matches.map((p, i) => {
              const picked = chosen.includes(p.slug), price = lowest(p);
              return <li key={p.slug} id={`${listId}-${i}`} role="option" aria-selected={picked}
                className={(i === active ? "is-active " : "") + (picked ? "is-picked" : "")}
                onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => toggle(p.slug)}>
                <span className="ws-combo-check" aria-hidden>{picked && <Check />}</span>
                <span className="ws-thumb">{p.details.media[0] ? <img src={p.details.media[0].url} alt="" /> : <ImageOff aria-hidden />}</span>
                <span className="ws-combo-name"><strong>{p.details.name}</strong>
                  <small>{categoryName(p.category)}{price != null ? ` · from ${formatPrice(String(price))}` : ""}</small></span>
                {p.status !== "published" && <StatusBadge status={productStatus(p.status)} />}
              </li>;
            })}
          </ul>}
        <div className="ws-combo-foot"><span>↑ ↓ to move · Enter to add or remove · Esc to close</span>
          <button type="button" className="ws-btn ws-btn--small" onClick={() => setOpen(false)}>Done</button></div>
      </div>}
      </div>
    </div>

    {chosen.length === 0 ? <p className="ws-muted ws-coll-empty">No products yet. Search above and pick the products to show.</p>
      : <>
        <p className="ws-coll-count">{chosen.length} product{chosen.length === 1 ? "" : "s"} · shown in this order; drag to reorder
          {hidden > 0 && <span className="ws-coll-warn"> · {hidden} not published, so not shown in the store</span>}</p>
        <ol className="ws-coll-list">
          {chosen.map((slug, index) => {
            const p = bySlug.get(slug), price = p && lowest(p);
            return <li key={slug} draggable className={dragging === slug ? "is-dragging" : ""}
              onDragStart={(e) => { setDragging(slug); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", slug); }}
              onDragEnd={() => setDragging(null)} onDragOver={(e) => { if (dragging) e.preventDefault(); }}
              onDrop={(e) => { e.preventDefault(); if (dragging) move(dragging, index); setDragging(null); }}>
              <span className="ws-coll-grip" aria-hidden><GripVertical /></span>
              <span className="ws-coll-pos">{index + 1}</span>
              <span className="ws-thumb">{p?.details.media[0] ? <img src={p.details.media[0].url} alt="" /> : <ImageOff aria-hidden />}</span>
              <span className="ws-combo-name"><strong>{p?.details.name ?? slug}</strong>
                <small>{p ? categoryName(p.category) : "No longer in the catalog"}{price != null ? ` · from ${formatPrice(String(price))}` : ""}</small></span>
              {p && p.status !== "published" && <StatusBadge status={productStatus(p.status)} />}
              <span className="ws-coll-tools">
                <button type="button" className="ws-icon-btn" disabled={index === 0} onClick={() => move(slug, index - 1)} aria-label={`Move ${p?.details.name ?? slug} up`} data-tip="Move up"><ArrowUp aria-hidden /></button>
                <button type="button" className="ws-icon-btn" disabled={index === chosen.length - 1} onClick={() => move(slug, index + 1)} aria-label={`Move ${p?.details.name ?? slug} down`} data-tip="Move down"><ArrowDown aria-hidden /></button>
                <button type="button" className="ws-icon-btn" onClick={() => toggle(slug)} aria-label={`Remove ${p?.details.name ?? slug}`} data-tip="Remove"><Trash2 aria-hidden /></button>
              </span>
            </li>;
          })}
        </ol>
      </>}
  </div>;
}
