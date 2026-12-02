import Link from "next/link";
import { ProductCarousel } from "@/components/home/product-carousel";
import { SectionHeading } from "@/components/home/section-heading";
import { ProductCard, type CardProduct } from "@/components/product/product-card";
import type { StorefrontCard, StorefrontRow } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format/currency";

export const storefrontCard = (item: StorefrontCard): CardProduct => ({
  slug: item.slug, href: "/shop/" + item.slug, name: item.name, image: item.image?.url, alt: item.image?.alt,
  price: formatPrice(item.price), note: item.available ? undefined : "Out of stock",
});

/** A collection staff marked "Show on homepage": its first products in the collection's order, and a link to all of it. */
export function CollectionRow({ row, tint = false }: { row: StorefrontRow; tint?: boolean }) {
  const id = "sf-row-" + row.slug;
  return (
    <section className={tint ? "sf-section sf-section--tint" : "sf-section"} aria-labelledby={id}>
      <div className="sf-width">
        <SectionHeading id={id} eyebrow="Collection" title={row.name} />
        <ProductCarousel label={row.name}>
          {row.products.map((item) => <ProductCard key={item.slug} product={storefrontCard(item)} />)}
        </ProductCarousel>
        <div className="sf-center"><Link href={"/collections/" + row.slug} className="sf-button sf-button--outline">View the collection</Link></div>
      </div>
    </section>
  );
}
