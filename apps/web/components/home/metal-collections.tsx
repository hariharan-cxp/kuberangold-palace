import Link from "next/link";
import { SectionHeading } from "@/components/home/section-heading";
import { metalTiles, storefrontImage } from "@/content/home-merchandising";
import type { StorefrontCollection } from "@/lib/catalog/types";

/** Gold and silver when the catalog has designs in them, then collections, up to three tiles so the row is always full. */
export function MetalCollections({ metals, collections }: { metals: string[]; collections: StorefrontCollection[] }) {
  const tiles: { name: string; text: string; href: string; src: string }[] = (["gold", "silver"] as const)
    .filter((metal) => metals.includes(metal))
    .map((metal) => ({ name: metalTiles[metal].name, text: metalTiles[metal].text, href: "/shop?metal=" + metal, src: storefrontImage(metalTiles[metal].image) }));
  for (const collection of collections.slice(0, 3 - tiles.length)) {
    tiles.push({ name: collection.name, text: collection.products === 1 ? "1 design" : collection.products + " designs",
      href: "/collections/" + collection.slug, src: collection.image });
  }
  if (!tiles.length) return null;
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-metal-title">
      <SectionHeading id="sf-metal-title" eyebrow="Collections" title="Shop by Metal and Collection" />
      <div className="sf-tiles">
        {tiles.map((tile) => (
          <Link key={tile.href} href={tile.href} className="sf-tile">
            <img src={tile.src} alt="" loading="lazy" />
            <span className="sf-tile-copy"><strong>{tile.name}</strong><span>{tile.text}</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
