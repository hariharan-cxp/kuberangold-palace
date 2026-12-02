import Link from "next/link";
import { ProductCarousel } from "@/components/home/product-carousel";
import { SectionHeading } from "@/components/home/section-heading";
import { ProductCard } from "@/components/product/product-card";
import { budgetPicks, toCard } from "@/content/home-merchandising";

export function BudgetPicks() {
  return (
    <section className="sf-section sf-section--tint" aria-labelledby="sf-budget-title">
      <div className="sf-width">
        <SectionHeading id="sf-budget-title" eyebrow="Gifts within reach" title="Under ₹25,000" text="Fine jewellery to give, or to keep." />
        <ProductCarousel label="jewellery under ₹25,000">
          {budgetPicks.map((item) => <ProductCard key={item.image} product={toCard(item)} />)}
        </ProductCarousel>
        <div className="sf-center"><Link href="/shop?price=15000-30000" className="sf-button sf-button--outline">Shop by price</Link></div>
      </div>
    </section>
  );
}
