"use client";

import { ImageOff, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { Choice, Field, FormActions, FormError, RequiredLegend, Row, Section } from "@/components/workspace/form";
import type { Category, StaffProduct, StaffVariant } from "@/lib/catalog/types";
import { saveProduct } from "@/lib/staff/staff-actions";

/** Create or edit a product: details, photos, sized variants with prices, and publication. Stock changes only in Stock. */
export function ProductForm({ product, categories }: { product?: StaffProduct; categories: Category[] }) {
  const [state, action, pending] = useActionState(saveProduct, {});
  const counter = useRef(100);
  const [variants, setVariants] = useState(() => (product?.variants ?? [undefined]).map((variant, id) => ({ id, variant: variant as StaffVariant | undefined })));
  const [images, setImages] = useState(() => (product?.details.media ?? [{ url: "", alt: "" }]).map((media, id) => ({ id, url: media.url, alt: media.alt })));
  const [status, setStatus] = useState(product?.status ?? "draft");
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    <input type="hidden" name="revision" value={product?.revision ?? 0} />
    {/* The web address is made from the name when the product is created, and never changes after that. */}
    {product ? <input type="hidden" name="slug" value={product.slug} /> : <input type="hidden" name="isNew" value="true" />}
    <Section title="Details">
      <Field label="Product name" required><input name="name" defaultValue={product?.details.name} required maxLength={120} /></Field>
      <Row>
        <Field label="Category" required hint={<>Managed in <Link href="/staff/categories/new">Categories</Link>, where you can add a new one.</>}>
          <select name="category" defaultValue={product?.category ?? ""} required>
          <option value="" disabled>Choose a category</option>
          {categories.filter((c) => c.active !== false || c.slug === product?.category).map((c) =>
            <option key={c.slug} value={c.slug}>{c.name}{c.active === false ? " (switched off)" : ""}</option>)}</select></Field>
        <Field label="Metal" required><select name="metal" defaultValue={product?.details.metal ?? "gold"}><option value="gold">Gold</option><option value="silver">Silver</option></select></Field>
      </Row>
      <Field label="Description" optional><textarea name="description" defaultValue={product?.details.description} maxLength={3000} rows={4} /></Field>
    </Section>
    <Section title="Photos" description="Up to 8. The first photo is the main one in lists and on the product page.">
      {images.map(({ id, url, alt }, index) => <div className="ws-subsection" key={id}>
        <div className="ws-subsection-head"><h3>{index === 0 ? "Main photo" : `Photo ${index + 1}`}</h3>
          <button type="button" className="ws-icon-btn" aria-label={`Remove photo ${index + 1}`} data-tip="Remove photo"
            onClick={() => setImages((items) => items.filter((item) => item.id !== id))}><Trash2 aria-hidden /></button></div>
        <div className="ws-with-thumb">
          <span className="ws-thumb">{url ? <img src={url} alt="" /> : <ImageOff aria-hidden />}</span>
          <Field label="Image URL" required><input name="image" defaultValue={url} required
            onChange={(e) => { const next = e.target.value; setImages((items) => items.map((item) => item.id === id ? { ...item, url: next } : item)); }} /></Field>
        </div>
        <Field label="Alternative text" required hint="Describe the photo for people who can't see it."><input name="alt" defaultValue={alt} required maxLength={180} /></Field>
      </div>)}
      <div><button type="button" className="ws-btn" disabled={images.length >= 8}
        onClick={() => { const id = counter.current++; setImages((items) => [...items, { id, url: "", alt: "" }]); }}><Plus aria-hidden />Add photo</button></div>
    </Section>
    <Section title="Variants and prices" description={<>Each size is a SKU with its own price. Stock changes through receipts and adjustments in <Link className="ws-link" href="/staff/stock">Stock</Link>; new SKUs start at zero.</>}>
      {variants.map(({ id, variant }, index) => <div key={id} className="ws-subsection">
        <div className="ws-subsection-head"><h3>{variant ? variant.sku : `New variant ${index + 1}`}</h3>
          {!variant && <button type="button" className="ws-icon-btn" aria-label={`Remove variant ${index + 1}`} data-tip="Remove variant"
            onClick={() => setVariants((items) => items.filter((item) => item.id !== id))}><Trash2 aria-hidden /></button>}</div>
        <Row>
          <Field label="SKU" required hint={variant ? "Fixed once saved." : undefined}><input name="sku" defaultValue={variant?.sku} readOnly={!!variant} required maxLength={50} spellCheck={false} /></Field>
          <Field label="Size" required><input name="size" defaultValue={variant?.details.size} required maxLength={60} /></Field>
        </Row>
        <Row>
          <Field label="Purity" required><input name="purity" defaultValue={variant?.details.purity} required maxLength={60} placeholder="22K (916)" /></Field>
          <Field label="Weight (g)" required><input name="weight" defaultValue={variant?.details.weight} inputMode="decimal" required /></Field>
          <Field label="Selling price (₹)" required><input name="price" defaultValue={variant?.price} inputMode="decimal" required /></Field>
        </Row>
        <input type="hidden" name="stock" value={variant?.stock ?? 0} />
        <details>
          <summary className="ws-link" style={{ cursor: "pointer" }}>Price breakdown (optional)</summary>
          <div style={{ marginTop: 12 }}><Row>
            <Field label="Metal value (₹)"><input name="metalCharge" inputMode="decimal" defaultValue={variant?.details.metalCharge} /></Field>
            <Field label="Making charges (₹)"><input name="makingCharge" inputMode="decimal" defaultValue={variant?.details.makingCharge} /></Field>
            <Field label="Stone charges (₹)"><input name="stoneCharge" inputMode="decimal" defaultValue={variant?.details.stoneCharge} /></Field>
            <Field label="Tax (₹)"><input name="tax" inputMode="decimal" defaultValue={variant?.details.tax} /></Field>
          </Row></div>
        </details>
      </div>)}
      <div><button type="button" className="ws-btn" disabled={variants.length >= 30}
        onClick={() => { const id = counter.current++; setVariants((items) => [...items, { id, variant: undefined }]); }}><Plus aria-hidden />Add variant</button></div>
    </Section>
    <Section title="Publication">
      <fieldset className="ws-field" style={{ border: 0, padding: 0 }}>
        <legend className="ws-label">Status<span className="ws-required" aria-hidden>*</span></legend>
        <div className="ws-choices">
          <Choice type="radio" name="status" value="draft" checked={status === "draft"} onChange={() => setStatus("draft")} hint="Only staff can see it.">Draft</Choice>
          <Choice type="radio" name="status" value="published" checked={status === "published"} onChange={() => setStatus("published")} hint="On the storefront for customers to buy.">Published</Choice>
          <Choice type="radio" name="status" value="archived" checked={status === "archived"} onChange={() => setStatus("archived")} hint="Off the storefront. Past orders keep it.">Archived</Choice>
        </div>
      </fieldset>
      <Field label="Reason for change" required hint="Kept in the product's history."><input name="reason" required maxLength={250}
        placeholder={product ? "For example: updated making charges" : "For example: new design for the wedding collection"} /></Field>
    </Section>
    <FormActions cancelHref={product ? "/staff/products/" + product.slug : "/staff/products"} submitLabel={product ? "Save product" : "Create product"} pending={pending} />
  </form>;
}
