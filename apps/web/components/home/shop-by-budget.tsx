import Link from "next/link";
import { SectionHeading } from "@/components/home/section-heading";
import { Icon, type IconName } from "@/components/ui/icon";
import { bandsWithDesigns } from "@/lib/catalog/price-bands";
import type { StorefrontSummary } from "@/lib/catalog/types";

// Values match the shop page's price filter.
const budgets: readonly { value: string; icon: IconName; title: string; text: string }[] = [
  { value: "under-15000", icon: "gift", title: "Under ₹15,000", text: "Everyday studs, chains and gifts" },
  { value: "15000-30000", icon: "heart", title: "₹15,000 – ₹30,000", text: "Rings, pendants and earrings" },
  { value: "30000-up", icon: "gem", title: "₹30,000 & Above", text: "Statement and bridal pieces" },
];

/** Only the price bands that have designs, so every card opens a page with something in it. */
export function ShopByBudget({ summary }: { summary: StorefrontSummary }) {
  const shown = budgets.filter((budget) => bandsWithDesigns(summary.priceBands).some((band) => band.key === budget.value));
  if (!shown.length) return null;
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-price-title">
      <SectionHeading id="sf-price-title" eyebrow="Shop by budget" title="Find Your Price" />
      <ul className={"sf-occasions sf-occasions--" + shown.length}>
        {shown.map(({ value, icon, title, text }) => (
          <li key={value}>
            <Link href={`/shop?price=${value}#catalog-results`}>
              <Icon name={icon} size={34} />
              <strong className="sf-price-title">{title}</strong>
              <span>{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
