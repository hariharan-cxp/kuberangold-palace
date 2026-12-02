import Link from "next/link";
import { SectionHeading } from "@/components/home/section-heading";
import { Icon, type IconName } from "@/components/ui/icon";

// Values match the shop page's price filter.
const budgets: readonly { value: string; icon: IconName; title: string; text: string }[] = [
  { value: "under-15000", icon: "gift", title: "Under ₹15,000", text: "Everyday studs, chains and gifts" },
  { value: "15000-30000", icon: "heart", title: "₹15,000 – ₹30,000", text: "Rings, pendants and earrings" },
  { value: "30000-up", icon: "gem", title: "₹30,000 & Above", text: "Statement and bridal pieces" },
];

export function ShopByBudget() {
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-price-title">
      <SectionHeading id="sf-price-title" eyebrow="Shop by budget" title="Find Your Price" />
      <ul className="sf-occasions sf-occasions--3">
        {budgets.map(({ value, icon, title, text }) => (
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
