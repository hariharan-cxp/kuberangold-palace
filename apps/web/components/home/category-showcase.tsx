import Link from "next/link";
import type { CSSProperties } from "react";
import { SectionHeading } from "@/components/home/section-heading";
import { categoryHref, categoryImage } from "@/lib/catalog/storefront";
import type { StorefrontCategory } from "@/lib/catalog/types";

/**
 * The categories that have designs, each with its photo, in the staff display order. Up to 7 sit in one row; more are split
 * into even rows (10 as 5 + 5, 8 as 4 + 4, 9 as 5 + 4) at the same circle size, so no row is left lopsided.
 */
export function CategoryShowcase({ categories }: { categories: StorefrontCategory[] }) {
  if (!categories.length) return null;
  const perRow = Math.ceil(categories.length / Math.ceil(categories.length / 7));
  return (
    <section className="sf-section sf-width sf-cat-section" aria-labelledby="sf-cat-title">
      <SectionHeading id="sf-cat-title" title="Shop by Category" text="Find the piece you are looking for." />
      <ul className="sf-circles" style={{ "--sf-per-row": perRow } as CSSProperties}>
        {categories.map((category) => {
          const image = categoryImage(category);
          return <li key={category.slug}>
            <Link href={categoryHref(category.slug)}>
              <span className="sf-circle"><img src={image.url} alt="" loading="lazy" /></span>
              <span>{category.name}</span>
            </Link>
          </li>;
        })}
      </ul>
    </section>
  );
}
