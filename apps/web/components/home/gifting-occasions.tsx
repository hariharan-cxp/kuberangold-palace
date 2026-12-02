import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import { SectionHeading } from "@/components/home/section-heading";
import { resolveLink } from "@/lib/catalog/storefront";
import type { StorefrontSummary } from "@/lib/catalog/types";

const occasions: readonly [IconName, string, string, string][] = [
  ["gem", "Wedding", "Bridal necklaces, bangles and rings", "necklaces"],
  ["heart", "Anniversary", "Solitaires and pendants", "rings"],
  ["gift", "Birthday", "Everyday earrings and chains", "earrings"],
  ["certificate", "Festive", "Traditional gold for every celebration", "bangles"],
];

/** Each occasion opens the category named here, or all jewellery when that category has no designs yet. */
export function GiftingOccasions({ summary }: { summary: StorefrontSummary }) {
  return (
    <section className="sf-section sf-width" id="gifting" aria-labelledby="sf-gift-title">
      <SectionHeading id="sf-gift-title" eyebrow="Gifting" title="What Are We Celebrating?" />
      <ul className="sf-occasions">
        {occasions.map(([icon, name, text, category]) => (
          <li key={name}>
            <Link href={resolveLink(summary, category, "").href}>
              <Icon name={icon} size={34} />
              <strong>{name}</strong>
              <span>{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
