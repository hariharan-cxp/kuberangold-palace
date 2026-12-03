"use client";

import { AlertTriangle, Check, ImageOff, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useId, useMemo, useRef, useState } from "react";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { Field, FormActions, FormError, RequiredLegend, Row, Section } from "@/components/workspace/form";
import { formatPrice } from "@/lib/format/currency";
import { staffRecordReceipt } from "@/lib/stock/stock-actions";
import type { StockLevel, StockReceiptSummary, Vendor } from "@/lib/stock/types";

type Line = { sku: string; quantity: string; cost: string };
type ProductOption = { slug: string; name: string; image?: string | null; skus: StockLevel[]; units: number };

/**
 * A new stock receipt, laid out like the vendor's invoice. Staff search for the vendor, then search products: picking one adds
 * a line for each of its sizes, showing the stock each has now, so only the quantities that arrived need typing (sizes left
 * empty are not saved). Line totals and the receipt's total units and cost are kept up to date to check against the invoice,
 * and an invoice number already recorded for the vendor is flagged before saving. Saving adds the stock; a saved receipt
 * can't be edited, so mistakes are fixed with a stock adjustment.
 */
export function StockReceiptForm({ vendors, skus, receipts, showCost, today, startWith }: {
  vendors: Vendor[]; skus: StockLevel[]; receipts: StockReceiptSummary[]; showCost: boolean; today: string; startWith?: string;
}) {
  const [state, action, pending] = useActionState(staffRecordReceipt, {});
  const products = useMemo(() => {
    const map = new Map<string, ProductOption>();
    for (const l of skus) {
      const p = map.get(l.productSlug) ?? { slug: l.productSlug, name: l.productName, image: l.image, skus: [], units: 0 };
      p.skus.push(l); p.units += l.stock; map.set(l.productSlug, p);
    }
    return [...map.values()];
  }, [skus]);
  const bySku = useMemo(() => new Map(skus.map((l) => [l.sku, l])), [skus]);
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [invoice, setInvoice] = useState("");
  const [added, setAdded] = useState<string[]>(() => startWith && products.some((p) => p.slug === startWith) ? [startWith] : []);
  const [lines, setLines] = useState<Record<string, Line>>(() => Object.fromEntries(
    (products.find((p) => p.slug === startWith)?.skus ?? []).map((l) => [l.sku, { sku: l.sku, quantity: "", cost: l.lastUnitCost ?? "" }])));
  const invoiceInput = useRef<HTMLInputElement>(null);

  const addProduct = (p: ProductOption) => {
    if (added.includes(p.slug)) return;
    setAdded((list) => [...list, p.slug]);
    // The cost starts as the size's latest receipt cost, when there is one; staff change it to match the invoice.
    setLines((current) => ({ ...current, ...Object.fromEntries(p.skus.map((l) => [l.sku, { sku: l.sku, quantity: "", cost: l.lastUnitCost ?? "" }])) }));
  };
  const removeProduct = (slug: string) => {
    setAdded((list) => list.filter((s) => s !== slug));
    setLines((current) => Object.fromEntries(Object.entries(current).filter(([sku]) => bySku.get(sku)?.productSlug !== slug)));
  };
  const setLine = (sku: string, change: Partial<Line>) => setLines((current) => ({ ...current, [sku]: { ...current[sku], ...change } }));

  const filled = Object.values(lines).filter((l) => /^[1-9]\d*$/.test(l.quantity));
  const units = filled.reduce((sum, l) => sum + Number(l.quantity), 0);
  const priced = filled.filter((l) => /^\d+(\.\d{1,2})?$/.test(l.cost));
  const totalCost = priced.reduce((sum, l) => sum + Number(l.quantity) * Number(l.cost), 0);
  const duplicate = vendor && invoice.trim()
    ? receipts.find((r) => r.vendorReference === vendor.reference && r.supplierReference.trim().toLowerCase() === invoice.trim().toLowerCase()) : undefined;

  // The browser's own check (run before the confirm dialog) also covers a repeated invoice number.
  useEffect(() => {
    invoiceInput.current?.setCustomValidity(duplicate ? `Invoice ${duplicate.supplierReference} is already recorded for this vendor as ${duplicate.reference}.` : "");
  }, [duplicate]);

  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    <Section title="Vendor and invoice">
      <VendorSearch vendors={vendors} vendor={vendor} onChange={setVendor} />
      <Row>
        <Field label="Vendor invoice or delivery note no." required>
          <input ref={invoiceInput} name="supplierReference" required maxLength={60} autoComplete="off" value={invoice} onChange={(e) => setInvoice(e.target.value)} /></Field>
        <Field label="Received on" required><input name="receivedOn" type="date" required max={today} defaultValue={today} /></Field>
      </Row>
      {duplicate && <p className="ws-receipt-dup" role="alert"><AlertTriangle aria-hidden />
        <span>Invoice {duplicate.supplierReference} from this vendor is already recorded as{" "}
          <Link className="ws-link" href={"/staff/stock-receipts/" + duplicate.reference}>{duplicate.reference}</Link> on {new Date(duplicate.receivedOn).toLocaleDateString("en-IN", { dateStyle: "medium" })}.
          Check the number, or fix that receipt with a stock adjustment.</span></p>}
    </Section>

    <Section title="Items received" description="Search for each product on the invoice. Its sizes are added below; enter how many of each arrived and leave the rest empty.">
      <ProductSearch products={products} added={added} onPick={addProduct} needed={filled.length === 0} />
      {added.length === 0 ? <p className="ws-muted ws-coll-empty">No products yet. Search above and pick the products on the invoice.</p>
        : added.map((slug) => {
          const p = products.find((x) => x.slug === slug)!;
          return <div key={slug} className="ws-receipt-product">
            <div className="ws-receipt-product-head">
              <span className="ws-thumb">{p.image ? <img src={p.image} alt="" /> : <ImageOff aria-hidden />}</span>
              <strong>{p.name}</strong>
              <button type="button" className="ws-icon-btn" aria-label={"Remove " + p.name} data-tip="Remove product" onClick={() => removeProduct(slug)}><Trash2 aria-hidden /></button>
            </div>
            <table className="ws-receipt-lines">
              <thead><tr><th>Size</th><th className="ws-hide-sm">SKU</th><th className="ws-num">In stock now</th><th className="ws-num">Quantity received</th>
                {showCost && <th className="ws-num">Cost per unit (₹)</th>}{showCost && <th className="ws-num ws-hide-sm">Line total</th>}</tr></thead>
              <tbody>{p.skus.map((l) => {
                const line = lines[l.sku] ?? { sku: l.sku, quantity: "", cost: "" };
                const on = /^[1-9]\d*$/.test(line.quantity);
                const total = on && /^\d+(\.\d{1,2})?$/.test(line.cost) ? Number(line.quantity) * Number(line.cost) : null;
                return <tr key={l.sku} className={on ? "is-on" : ""}>
                  <td><strong>{l.size || "One size"}</strong></td>
                  <td className="ws-hide-sm ws-mono">{l.sku}</td>
                  <td className="ws-num">{l.stock}</td>
                  <td className="ws-num">
                    {/* Every size is sent; sizes left empty are dropped before saving. */}
                    <input type="hidden" name="sku" value={l.sku} />
                    <input name="quantity" inputMode="numeric" pattern="[1-9][0-9]*" maxLength={6} placeholder="0" aria-label={`Quantity of size ${l.size || l.sku}`}
                      value={line.quantity} onChange={(e) => setLine(l.sku, { quantity: e.target.value.replace(/\D/g, "") })} />
                  </td>
                  {showCost && <td className="ws-num"><input name="unitCost" inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" maxLength={12} placeholder="—"
                    aria-label={`Cost per unit of size ${l.size || l.sku}`} value={line.cost} onChange={(e) => setLine(l.sku, { cost: e.target.value })} /></td>}
                  {showCost && <td className="ws-num ws-hide-sm">{total != null ? formatPrice(total.toFixed(2)) : "—"}</td>}
                </tr>;
              })}</tbody>
            </table>
          </div>;
        })}
      {added.length > 0 && <dl className="ws-receipt-totals">
        <div><dt>Sizes</dt><dd>{filled.length}</dd></div>
        <div><dt>Units</dt><dd>{units}</dd></div>
        {showCost && <div><dt>Total cost</dt><dd>{formatPrice(totalCost.toFixed(2))}{priced.length < filled.length &&
          <small>{filled.length - priced.length} size{filled.length - priced.length === 1 ? "" : "s"} without a cost</small>}</dd></div>}
      </dl>}
    </Section>

    <Section title="Notes">
      <Field label="Notes" optional><textarea name="notes" maxLength={500} rows={2} /></Field>
    </Section>
    <FormActions cancelHref="/staff/stock-receipts" submitLabel="Save receipt" note={units ? `${units} unit${units === 1 ? "" : "s"} will be added to stock.` : "Saving adds the stock straight away."} submit={
      <ConfirmSubmit variant="primary" tone="primary" label="Save receipt and add stock" pending={pending} title="Save this receipt?"
        message={`${units} unit${units === 1 ? "" : "s"} across ${filled.length} size${filled.length === 1 ? "" : "s"}${vendor ? " from " + vendor.name : ""}${showCost && priced.length ? ", costing " + formatPrice(totalCost.toFixed(2)) : ""}, are added to stock straight away. A saved receipt can't be edited; a mistake is corrected with a stock adjustment.`}
        confirmLabel="Save and add stock" />} />
  </form>;
}

/** Search the active vendors by name, city or KP-VEN number. The chosen vendor is sent as vendorReference. */
function VendorSearch({ vendors, vendor, onChange }: { vendors: Vendor[]; vendor: Vendor | null; onChange: (v: Vendor | null) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = vendors.filter((v) => words.every((w) => `${v.name} ${v.city ?? ""} ${v.reference}`.toLowerCase().includes(w))).slice(0, 50);
  useEffect(() => setActive(0), [query]);
  useEffect(() => { input.current?.setCustomValidity(vendor ? "" : "Choose the vendor from the list."); }, [vendor]);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  const pick = (v: Vendor) => { onChange(v); setQuery(""); setOpen(false); };
  return <div ref={box} className="ws-field">
    <span className="ws-label">Vendor<span className="ws-required" aria-hidden>*</span></span>
    <input type="hidden" name="vendorReference" value={vendor?.reference ?? ""} />
    <div className="ws-combo-anchor">
      <label className="ws-combo-search">
        <Search aria-hidden />
        <input ref={input} type="text" role="combobox" aria-expanded={open} aria-controls={listId} aria-label="Vendor" required autoComplete="off"
          placeholder="Search vendor name, city or KP-VEN number…" value={vendor && !open ? `${vendor.name} · ${vendor.reference}` : query}
          onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); onChange(null); setOpen(true); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, matches.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
            else if (e.key === "Enter") { e.preventDefault(); if (open && matches[active]) pick(matches[active]); }
            else if (e.key === "Escape") setOpen(false);
          }} />
        {vendor && <button type="button" className="ws-combo-clear" aria-label="Clear vendor" onClick={() => { onChange(null); setQuery(""); input.current?.focus(); }}><X aria-hidden /></button>}
      </label>
      {open && <div className="ws-combo-panel">
        {matches.length === 0 ? <p className="ws-combo-empty">No active vendor matches. Add the vendor under Vendors first.</p>
          : <ul id={listId} role="listbox" className="ws-combo-list">{matches.map((v, i) =>
            <li key={v.reference} role="option" aria-selected={vendor?.reference === v.reference} className={(i === active ? "is-active " : "") + (vendor?.reference === v.reference ? "is-picked" : "")}
              onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(v)}>
              <span className="ws-combo-name"><strong>{v.name}</strong><small>{[v.reference, v.city, v.contactPerson].filter(Boolean).join(" · ")}</small></span>
              <small className="ws-muted">{v.receiptCount} receipt{v.receiptCount === 1 ? "" : "s"}</small>
            </li>)}</ul>}
      </div>}
    </div>
  </div>;
}

/** Search products by name or SKU; picking one adds a line for each of its sizes. Added products show a tick. */
function ProductSearch({ products, added, onPick, needed }: { products: ProductOption[]; added: string[]; onPick: (p: ProductOption) => void; needed: boolean }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = products.filter((p) => words.every((w) => `${p.name} ${p.skus.map((l) => l.sku).join(" ")}`.toLowerCase().includes(w)))
    .sort((a, b) => a.name.localeCompare(b.name)).slice(0, 50);
  useEffect(() => setActive(0), [query]);
  useEffect(() => { input.current?.setCustomValidity(needed ? "Add a product and enter how many arrived." : ""); }, [needed]);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  return <div ref={box} className="ws-combo-anchor">
    <label className="ws-combo-search">
      <Search aria-hidden />
      <input ref={input} type="search" role="combobox" aria-expanded={open} aria-controls={listId} aria-label="Search products to add" autoComplete="off"
        placeholder="Search products by name or SKU…" value={query} onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, matches.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
          else if (e.key === "Enter") { e.preventDefault(); if (open && matches[active]) onPick(matches[active]); }
          else if (e.key === "Escape") { if (query) setQuery(""); else setOpen(false); }
        }} />
    </label>
    {open && <div className="ws-combo-panel">
      {matches.length === 0 ? <p className="ws-combo-empty">No products match. Try another name or SKU.</p>
        : <ul id={listId} role="listbox" className="ws-combo-list">{matches.map((p, i) => {
          const picked = added.includes(p.slug);
          return <li key={p.slug} role="option" aria-selected={picked} className={(i === active ? "is-active " : "") + (picked ? "is-picked" : "")}
            onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(p)}>
            <span className="ws-combo-check" aria-hidden>{picked && <Check />}</span>
            <span className="ws-thumb">{p.image ? <img src={p.image} alt="" /> : <ImageOff aria-hidden />}</span>
            <span className="ws-combo-name"><strong>{p.name}</strong>
              <small>{p.skus.length} size{p.skus.length === 1 ? "" : "s"} ({p.skus.map((l) => l.size || "one size").join(", ")}) · {p.units} in stock</small></span>
            {picked && <small className="ws-muted">Added</small>}
          </li>;
        })}</ul>}
      <div className="ws-combo-foot"><span>Pick each product on the invoice · Enter to add · Esc to close</span>
        <button type="button" className="ws-btn ws-btn--small" onClick={() => setOpen(false)}>Done</button></div>
    </div>}
  </div>;
}
