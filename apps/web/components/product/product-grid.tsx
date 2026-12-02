import { ProductCard } from "@/components/product/product-card";
import type { PublicProduct } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format/currency";

export function ProductGrid({ products }: { products: PublicProduct[] }) {
  if (!products.length) return <div className="sf-empty"><p>No jewellery matches your selection.</p><p className="sf-muted">Try clearing a filter or searching for something else.</p></div>;
  return <div className="sf-grid sf-grid--4">
    {products.map(({ slug, details, variants }, index) => {
      const prices = variants.map((variant) => Number(variant.price));
      const image = details.media[0];
      const from = new Set(prices).size > 1 ? "From " : "";
      return <ProductCard key={slug} eager={index < 4} product={{
        slug, href: "/shop/" + slug, name: details.name, image: image?.url, alt: image?.alt,
        price: prices.length ? from + formatPrice(String(Math.min(...prices))) : "Price on request",
        note: variants.some((variant) => variant.available) ? undefined : "Out of stock",
      }} />;
    })}
  </div>;
}
