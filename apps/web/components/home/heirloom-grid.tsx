import { SectionHeading } from "@/components/home/section-heading";
import { ProductCard } from "@/components/product/product-card";
import { heirloomPieces, toCard } from "@/content/home-merchandising";

export function HeirloomGrid() {
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-heirloom-title">
      <SectionHeading id="sf-heirloom-title" eyebrow="Statement pieces" title="Heirlooms in the Making" text="Pieces to wear on the big days and pass on after." />
      <div className="sf-grid sf-grid--6">
        {heirloomPieces.map((item) => <ProductCard key={item.image} product={toCard(item)} />)}
      </div>
    </section>
  );
}
