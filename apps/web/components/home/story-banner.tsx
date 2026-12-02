import Link from "next/link";
import { heritageStory, storefrontImage } from "@/content/home-merchandising";
import { resolveLink } from "@/lib/catalog/storefront";
import type { StorefrontSummary } from "@/lib/catalog/types";

export function StoryBanner({ summary }: { summary: StorefrontSummary }) {
  const link = resolveLink(summary, heritageStory.category, heritageStory.action);
  return (
    <section className="sf-story" aria-labelledby="sf-story-title">
      <img src={storefrontImage(heritageStory.image)} alt={heritageStory.alt} loading="lazy" />
      <div className="sf-story-copy">
        <p className="sf-eyebrow">The Heritage Edit</p>
        <h2 id="sf-story-title">Craft that carries a story</h2>
        <p>Collar, fringe and link necklaces that draw on temple-jewellery traditions, finished for today.</p>
        <Link href={link.href} className="sf-button">{link.action}</Link>
      </div>
    </section>
  );
}
