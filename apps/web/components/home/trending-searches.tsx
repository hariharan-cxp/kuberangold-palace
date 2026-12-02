import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { categoryHref } from "@/lib/catalog/storefront";
import type { StorefrontSummary } from "@/lib/catalog/types";

/** Quick links to every category and collection that has designs, so none leads to an empty page. */
export function TrendingSearches({ summary }: { summary: StorefrontSummary }) {
  const links = [
    ...summary.categories.map((item) => ({ label: item.name, href: categoryHref(item.slug) })),
    ...summary.collections.map((item) => ({ label: item.name, href: "/collections/" + item.slug })),
  ];
  if (!links.length) return null;
  return (
    <section className="sf-section sf-section--tint" aria-labelledby="sf-trending-title">
      <div className="sf-width sf-trending">
        <h2 id="sf-trending-title">Popular right now</h2>
        <ul>
          {links.map((link) => (
            <li key={link.href}><Link href={link.href}><Icon name="search" size={15} />{link.label}</Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
