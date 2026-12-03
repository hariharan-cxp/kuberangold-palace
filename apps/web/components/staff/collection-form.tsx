"use client";

import { ImagePicker } from "@/components/staff/image-picker";
import { useActionState, useState } from "react";
import { Choice, Field, FormActions, FormError, RequiredLegend, Section } from "@/components/workspace/form";
import type { Category, Collection, StaffProduct } from "@/lib/catalog/types";
import { CollectionProducts } from "@/components/staff/collection-products";
import { saveCollection } from "@/lib/staff/staff-actions";

/** Create or edit a collection: its name and image, and the products it shows, in order. Only published products appear in the store. */
export function CollectionForm({ collection, products, categories }: { collection?: Collection; products: StaffProduct[]; categories: Category[] }) {
  const [state, action, pending] = useActionState(saveCollection, {});
  const [active, setActive] = useState(collection?.active ?? true);
  const [onHomepage, setOnHomepage] = useState(collection?.homepagePosition != null);
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    <input type="hidden" name="isNew" value={String(!collection)} />
    {/* The web address is made from the name when the collection is created, and never changes after that. */}
    {collection && <input type="hidden" name="slug" value={collection.slug} />}
    <Section title="Details">
      <Field label="Collection name" required><input name="name" defaultValue={collection?.name} required maxLength={120} /></Field>
    </Section>
    <Section title="Banner" description="The wide photo at the top of the collection page and on its card. At least 1200 pixels wide; a landscape photo works best.">
      <ImagePicker shape="banner" urlField="image" altField="imageAlt" required label="Banner"
        initial={collection?.image ? [{ url: collection.image, alt: collection.imageAlt }] : []} />
    </Section>
    <Section title="Products" description="Choose the products to show, in order. Only published products appear on the storefront.">
      <CollectionProducts products={products} categories={categories} initial={collection?.products ?? []} />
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
