"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { saveProduct } from "@/lib/staff/staff-actions";
import type { Category, StaffProduct, StaffVariant } from "@/lib/catalog/types";

export function ProductEditor({ product, categories }: { product?: StaffProduct; categories: Category[] }) {
  const [state, action, pending] = useActionState(saveProduct, {});
  const counter = useRef(100);
  const [variants, setVariants] = useState(() => (product?.variants ?? []).map((variant, id) => ({ id, variant: variant as StaffVariant | undefined })));
  const [images, setImages] = useState(() => (product?.details.media ?? []).map((media, id) => ({ id, url: media.url, alt: media.alt })));

  return <form className="palace-editor" onSubmit={(event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }}>
    <input type="hidden" name="revision" value={product?.revision ?? 0} />
    <fieldset><legend>Product details</legend><div className="palace-fields">
      <label>Name<input name="name" defaultValue={product?.details.name} required maxLength={120} /></label>
      <label>URL slug<input name="slug" defaultValue={product?.slug} readOnly={!!product} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} /></label>
      <label>Category<select name="category" defaultValue={product?.category} required>
        {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
      <label>Metal<select name="metal" defaultValue={product?.details.metal}><option value="gold">Gold</option><option value="silver">Silver</option></select></label>
      <label className="palace-full">Description<textarea name="description" defaultValue={product?.details.description} maxLength={3000} rows={3} /></label>
    </div></fieldset>
    <fieldset><legend>Photos</legend>
      {images.map(({ id, url, alt }) => <div className="palace-fields palace-editor-row" key={id}>
        <label>Image URL<input name="image" defaultValue={url} required /></label>
        <label>Alternative text<input name="alt" defaultValue={alt} required maxLength={180} /></label>
        <button type="button" className="palace-secondary" onClick={() => setImages((items) => items.filter((item) => item.id !== id))}>Remove photo</button>
      </div>)}
      <button type="button" className="palace-secondary" disabled={images.length >= 8}
        onClick={() => { const id = counter.current++; setImages((items) => [...items, { id, url: "", alt: "" }]); }}>Add photo</button>
    </fieldset>
    <fieldset><legend>Variants and price</legend>
      <p className="palace-hint">Stock changes through stock receipts and adjustments in <a href="/staff/stock">Stock</a>, so every change is recorded. New SKUs start at zero.</p>
      {variants.map(({ id, variant }, index) => <fieldset key={id}><legend>Variant {index + 1}</legend>
        <div className="palace-fields">
          <label>SKU<input name="sku" defaultValue={variant?.sku} readOnly={!!variant} required maxLength={50} /></label>
          <label>Size<input name="size" defaultValue={variant?.details.size} required maxLength={60} /></label>
          <label>Purity<input name="purity" defaultValue={variant?.details.purity} required maxLength={60} /></label>
          <label>Weight in grams<input name="weight" defaultValue={variant?.details.weight} inputMode="decimal" required /></label>
          <label>Selling price (INR)<input name="price" defaultValue={variant?.price} inputMode="decimal" required /></label>
          <label>Stock units<input name="stock" defaultValue={variant?.stock ?? 0} readOnly tabIndex={-1} />
            {variant && <a href={"/staff/stock?sku=" + encodeURIComponent(variant.sku)}>History and adjust</a>}</label>
        </div>
        <details><summary>Optional price breakdown</summary><div className="palace-fields">
          <label>Metal<input name="metalCharge" inputMode="decimal" defaultValue={variant?.details.metalCharge} /></label>
          <label>Making charges<input name="makingCharge" inputMode="decimal" defaultValue={variant?.details.makingCharge} /></label>
          <label>Stone charges<input name="stoneCharge" inputMode="decimal" defaultValue={variant?.details.stoneCharge} /></label>
          <label>Tax<input name="tax" inputMode="decimal" defaultValue={variant?.details.tax} /></label>
        </div></details>
        {!variant && <button type="button" className="palace-secondary" onClick={() => setVariants((items) => items.filter((item) => item.id !== id))}>Remove variant</button>}
      </fieldset>)}
      <button type="button" className="palace-secondary" disabled={variants.length >= 30}
        onClick={() => { const id = counter.current++; setVariants((items) => [...items, { id, variant: undefined }]); }}>Add variant</button>
    </fieldset>
    <fieldset><legend>Publication</legend><div className="palace-fields">
      <label>Status<select name="status" defaultValue={product?.status ?? "draft"}>
        <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
      </select></label>
      <label>Reason for change<input name="reason" required maxLength={250} /></label>
    </div></fieldset>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : "Save product"}</button>
  </form>;
}
