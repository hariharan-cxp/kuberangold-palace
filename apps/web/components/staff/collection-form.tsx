"use client";

import { ArrowDown, ArrowUp, ImageOff, Plus, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { StatusBadge } from "@/components/workspace/status-badge";
import { Choice, Field, FormActions, FormError, RequiredLegend, Section } from "@/components/workspace/form";
import type { Collection, StaffProduct } from "@/lib/catalog/types";
import { saveCollection } from "@/lib/staff/staff-actions";
import { productStatus } from "@/lib/staff/status";

/** Create or edit a collection: its name and image, and the products it shows, in order. Only published products appear in the store. */
export function CollectionForm({ collection, products }: { collection?: Collection; products: StaffProduct[] }) {
  const [state, action, pending] = useActionState(saveCollection, {});
  const [chosen, setChosen] = useState<string[]>(collection?.products ?? []);
  const [adding, setAdding] = useState("");
  const [image, setImage] = useState(collection?.image ?? "");
  const [active, setActive] = useState(collection?.active ?? true);
  const [onHomepage, setOnHomepage] = useState(collection?.homepagePosition != null);
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const move = (index: number, by: number) => setChosen((list) => {
    const next = [...list];
    [next[index], next[index + by]] = [next[index + by]!, next[index]!];
    return next;
  });
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    <input type="hidden" name="isNew" value={String(!collection)} />
    <input type="hidden" name="products" value={chosen.join("\n")} />
    <Section title="Details">
      <Field label="Collection name" required><input name="name" defaultValue={collection?.name} required maxLength={120} /></Field>
      <Field label="URL slug" required hint={collection ? "The slug can't change once the collection exists." : "Lower-case words joined by hyphens, for example bridal-edit."}>
        <input name="slug" defaultValue={collection?.slug} readOnly={!!collection} required pattern="[a-z0-9]+(-[a-z0-9]+)*" spellCheck={false} /></Field>
    </Section>
    <Section title="Featured image">
      <Field label="Image URL" required hint="A path under /images or a full https:// address."><input name="image" value={image} onChange={(e) => setImage(e.target.value)} required /></Field>
      <span className="ws-thumb" style={{ width: 96, height: 96 }}>{image ? <img src={image} alt="Preview" /> : <ImageOff aria-hidden />}</span>
      <Field label="Alternative text" required hint="Describe the image for people who can't see it."><input name="imageAlt" defaultValue={collection?.imageAlt} required /></Field>
    </Section>
    <Section title="Products" description="Shown in this order. Only published products appear on the storefront.">
      {chosen.length === 0 ? <p className="ws-muted" style={{ margin: 0 }}>No products yet. Add them below.</p>
        : <ol className="ws-picklist">
          {chosen.map((slug, index) => {
            const product = bySlug.get(slug);
            return <li key={slug}>
              <span className="ws-picklist-pos">{index + 1}</span>
              <span className="ws-picklist-name">{product?.details.name ?? slug}<small>{slug}</small></span>
              <span className="ws-picklist-tools">
                {product && <StatusBadge status={productStatus(product.status)} />}
                <button type="button" className="ws-icon-btn" disabled={index === 0} onClick={() => move(index, -1)} aria-label={"Move " + slug + " up"}><ArrowUp aria-hidden /></button>
                <button type="button" className="ws-icon-btn" disabled={index === chosen.length - 1} onClick={() => move(index, 1)} aria-label={"Move " + slug + " down"}><ArrowDown aria-hidden /></button>
                <button type="button" className="ws-icon-btn" onClick={() => setChosen((list) => list.filter((s) => s !== slug))} aria-label={"Remove " + slug}><Trash2 aria-hidden /></button>
              </span>
            </li>;
          })}
        </ol>}
      <div className="ws-row" style={{ alignItems: "flex-end" }}>
        <div style={{ flex: 1, minWidth: 220 }}><Field label="Add a product"><select value={adding} onChange={(e) => setAdding(e.target.value)}>
          <option value="">Choose a product</option>
          {products.filter((p) => !chosen.includes(p.slug)).map((p) => <option key={p.slug} value={p.slug}>{p.details.name} · {productStatus(p.status).label}</option>)}
        </select></Field></div>
        <button type="button" className="ws-btn" disabled={!adding} onClick={() => { setChosen((list) => [...list, adding]); setAdding(""); }}><Plus aria-hidden />Add</button>
      </div>
    </Section>
    <Section title="Visibility">
      <input type="hidden" name="active" value={String(active)} />
      <div className="ws-choices">
        <Choice type="radio" name="visibility" checked={active} onChange={() => setActive(true)} hint="Shown on the storefront when it has a published product.">Active</Choice>
        <Choice type="radio" name="visibility" checked={!active} onChange={() => setActive(false)} hint="Hidden from the storefront; kept with its products.">Inactive</Choice>
      </div>
    </Section>
    <Section title="Homepage" description="Collections shown on the homepage each get a row of their first 8 published products, in position order.">
      <Choice type="checkbox" name="onHomepage" checked={onHomepage} onChange={() => setOnHomepage((on) => !on)}
        hint="Only while the collection is active and has a published product.">Show on homepage</Choice>
      {onHomepage && <Field label="Position" required hint="1 is the first row on the homepage. Collections with the same number are sorted by name.">
        <input name="homepagePosition" type="number" min={1} max={99} step={1} required inputMode="numeric"
          defaultValue={collection?.homepagePosition ?? 1} style={{ maxWidth: 120 }} /></Field>}
    </Section>
    <FormActions cancelHref={collection ? "/staff/collections/" + collection.slug : "/staff/collections"} submitLabel={collection ? "Save collection" : "Create collection"} pending={pending} />
  </form>;
}
