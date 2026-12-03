"use client";

import { useActionState, useState } from "react";
import { ImagePicker } from "@/components/staff/image-picker";
import { Choice, Field, FormActions, FormError, RequiredLegend, Section } from "@/components/workspace/form";
import type { Category } from "@/lib/catalog/types";
import { saveCategory } from "@/lib/staff/staff-actions";

/**
 * Create or edit a category: its name, an optional storefront photo, its display order and whether it is active. The web
 * address is made from the name when the category is created and never changes after that.
 */
export function CategoryForm({ category, published = 0 }: { category?: Category; published?: number }) {
  const [state, action, pending] = useActionState(saveCategory, {});
  const [active, setActive] = useState(category?.active ?? true);
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    {category ? <input type="hidden" name="slug" value={category.slug} /> : <input type="hidden" name="isNew" value="true" />}
    <Section title="Details">
      {/* Name and order share a row: the name wide, the order narrow (one column each on phones). */}
      <div className="ws-field-row ws-field-row--name-order">
        <Field label="Category name" required hint="Shown in the storefront menus and filters, for example Nose Pins.">
          <input name="name" defaultValue={category?.name} required maxLength={60} /></Field>
        <Field label="Display order" optional hint="1 comes first. Empty: after, by name.">
          <input name="position" type="number" min={1} max={99} step={1} inputMode="numeric" defaultValue={category?.position ?? ""} /></Field>
      </div>
    </Section>
    <Section title="Photo" description="The round photo in Shop by Category and the menus. Leave it empty to use the first photo of a published product in this category.">
      <ImagePicker shape="round" urlField="image" altField="imageAlt" label="Photo"
        initial={category?.image ? [{ url: category.image, alt: category.imageAlt ?? "" }] : []} />
    </Section>
    <Section title="Visibility">
      <input type="hidden" name="active" value={String(active)} />
      <div className="ws-choices">
        <Choice type="radio" name="visibility" checked={active} onChange={() => setActive(true)}
          hint="Can be chosen for products, and shown on the storefront once it has a published product.">Active</Choice>
        <Choice type="radio" name="visibility" checked={!active} onChange={() => setActive(false)} disabled={published > 0}
          hint={published > 0 ? `It has ${published} published product${published === 1 ? "" : "s"}. Move or unpublish them first.`
            : "Hidden from the storefront and from the product form's category list."}>Inactive</Choice>
      </div>
    </Section>
    <FormActions cancelHref="/staff/categories" submitLabel={category ? "Save category" : "Create category"} pending={pending} />
  </form>;
}
