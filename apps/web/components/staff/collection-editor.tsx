"use client";

import { startTransition, useActionState } from "react";
import type { Collection, StaffProduct } from "@/lib/catalog/types";
import { saveCollection } from "@/lib/staff/staff-actions";

export function CollectionEditor({ collection, products }: { collection?: Collection; products: StaffProduct[] }) {
  const [state, action, pending] = useActionState(saveCollection, {});
  return <form className="palace-editor" onSubmit={(event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }}>
    <div className="palace-fields">
      <label>Name<input name="name" defaultValue={collection?.name} required maxLength={120} /></label>
      <label>URL slug<input name="slug" defaultValue={collection?.slug} readOnly={!!collection} required pattern="[a-z0-9]+(-[a-z0-9]+)*" /></label>
      <label>Featured image URL<input name="image" defaultValue={collection?.image} required /></label>
      <label>Image alternative text<input name="imageAlt" defaultValue={collection?.imageAlt} required /></label>
      <label className="palace-full">Product slugs in display order
        <textarea name="products" defaultValue={collection?.products.join("\n")} rows={4} />
      </label>
    </div>
    {products.length > 0 && <details><summary>Available product slugs</summary>
      <ul>{products.map((product) => <li key={product.slug}>{product.details.name} · {product.slug} · {product.status}</li>)}</ul>
    </details>}
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : "Save collection"}</button>
  </form>;
}
