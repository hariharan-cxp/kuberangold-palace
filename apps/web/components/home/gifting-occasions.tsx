import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import { SectionHeading } from "@/components/home/section-heading";

const occasions: readonly [IconName, string, string, string][] = [
  ["gem", "Wedding", "Bridal sets, bangles and rings", "/shop?metal=gold"],
  ["heart", "Anniversary", "Solitaires and diamond pendants", "/shop?category=rings"],
  ["gift", "Birthday", "Everyday earrings and chains", "/shop?category=earrings"],
  ["certificate", "Festive", "Traditional gold for every celebration", "/shop?category=bangles"],
];

export function GiftingOccasions() {
  return (
    <section className="sf-section sf-width" id="gifting" aria-labelledby="sf-gift-title">
      <SectionHeading id="sf-gift-title" eyebrow="Gifting" title="What Are We Celebrating?" />
      <ul className="sf-occasions">
        {occasions.map(([icon, name, text, href]) => (
          <li key={name}>
            <Link href={href}>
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
