import Link from "next/link";
import { SectionHeading } from "@/components/home/section-heading";
import { metalCollections, storefrontImage } from "@/content/home-merchandising";

export function MetalCollections() {
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-metal-title">
      <SectionHeading id="sf-metal-title" eyebrow="Collections" title="Shop by Metal" />
      <div className="sf-tiles">
        {metalCollections.map((metal) => (
          <Link key={metal.name} href={metal.href} className="sf-tile">
            <img src={storefrontImage(metal.image)} alt="" loading="lazy" />
            <span className="sf-tile-copy"><strong>{metal.name}</strong><span>{metal.text}</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
