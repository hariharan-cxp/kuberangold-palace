import Link from "next/link";
import { everydayFeature, storefrontImage } from "@/content/home-merchandising";

export function EverydayFeature() {
  return (
    <section className="sf-story sf-story--reverse" aria-labelledby="sf-everyday-title">
      <img src={storefrontImage(everydayFeature.image)} alt={everydayFeature.alt} loading="lazy" />
      <div className="sf-story-copy">
        <p className="sf-eyebrow">Daily Wear</p>
        <h2 id="sf-everyday-title">Gold you never take off</h2>
        <p>Light chains, small studs and slim bands made for office days, weekends and everything between.</p>
        <Link href="/shop?category=chains" className="sf-button">Shop daily wear</Link>
      </div>
    </section>
  );
}
