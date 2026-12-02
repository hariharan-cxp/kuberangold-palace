import Link from "next/link";
import { SectionHeading } from "@/components/home/section-heading";
import { priceLinks } from "@/content/navigation";

export function ShopByBudget() {
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-price-title">
      <SectionHeading id="sf-price-title" eyebrow="Shop by budget" title="Find Your Price" text="Every piece is BIS hallmarked, whatever you spend." />
      <ul className="sf-budgets">
        {priceLinks.map(([label, value]) => (
          <li key={value}>
            <Link href={`/shop?price=${value}#catalog-results`}>
              <span>Jewellery</span>
              <strong>{label}</strong>
              <span className="sf-budgets-action">Explore</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
