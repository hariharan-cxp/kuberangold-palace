import Link from "next/link";
import { SectionHeading } from "@/components/home/section-heading";
import { categoryHref, categoryImage } from "@/lib/catalog/storefront";
import type { StorefrontCategory } from "@/lib/catalog/types";

/** The catalog's categories that have designs, each with a product photo (or the category's stock photo). */
export function CategoryShowcase({ categories }: { categories: StorefrontCategory[] }) {
  if (!categories.length) return null;
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-cat-title">
      <SectionHeading id="sf-cat-title" title="Shop by Category" text="Find the piece you are looking for." />
      <ul className="sf-circles">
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
