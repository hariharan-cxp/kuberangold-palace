import Link from "next/link";
import { heritageStory, storefrontImage } from "@/content/home-merchandising";

export function StoryBanner() {
  return (
    <section className="sf-story" aria-labelledby="sf-story-title">
      <img src={storefrontImage(heritageStory.image)} alt={heritageStory.alt} loading="lazy" />
      <div className="sf-story-copy">
        <p className="sf-eyebrow">The Heritage Edit</p>
        <h2 id="sf-story-title">Craft that carries a story</h2>
        <p>Collar, fringe and link necklaces that draw on temple-jewellery traditions, finished for today.</p>
        <Link href="/shop?category=necklaces" className="sf-button">Shop necklaces</Link>
      </div>
    </section>
  );
}
