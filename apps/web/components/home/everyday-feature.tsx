import Link from "next/link";
import { everydayFeature, storefrontImage } from "@/content/home-merchandising";
import { resolveLink } from "@/lib/catalog/storefront";
import type { StorefrontSummary } from "@/lib/catalog/types";

export function EverydayFeature({ summary }: { summary: StorefrontSummary }) {
  const link = resolveLink(summary, everydayFeature.category, everydayFeature.action);
  return (
    <section className="sf-story sf-story--reverse" aria-labelledby="sf-everyday-title">
      <img src={storefrontImage(everydayFeature.image)} alt={everydayFeature.alt} loading="lazy" />
      <div className="sf-story-copy">
        <p className="sf-eyebrow">Daily Wear</p>
        <h2 id="sf-everyday-title">Gold you never take off</h2>
        <p>Light chains, small studs and slim bands made for office days, weekends and everything between.</p>
        <Link href={link.href} className="sf-button">{link.action}</Link>
      </div>
    </section>
  );
}
