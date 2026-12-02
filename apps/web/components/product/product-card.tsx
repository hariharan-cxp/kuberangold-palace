import Link from "next/link";
import { Icon } from "@/components/ui/icon";

export type CardProduct = {
  href: string; name: string; image?: string; alt?: string;
  price: string; mrp?: string; tag?: string; note?: string;
};

export function ProductCard({ product, eager = false }: { product: CardProduct; eager?: boolean }) {
  const { href, name, image, alt, price, mrp, tag, note } = product;
  return (
    <article className="sf-card">
      <Link href={href} className="sf-card-link">
        <div className="sf-card-photo">
          {image ? <img src={image} alt={alt ?? ""} loading={eager ? "eager" : "lazy"} />
            : <span className="sf-card-placeholder"><Icon name="gem" size={40} /></span>}
          {tag && <span className="sf-card-tag">{tag}</span>}
        </div>
        <h3 className="sf-card-name">{name}</h3>
        <p className="sf-card-price">
          <strong>{price}</strong>
          {mrp && <del aria-label={`Was ${mrp}`}>{mrp}</del>}
        </p>
        {note && <p className="sf-card-note">{note}</p>}
      </Link>
      <button type="button" className="sf-card-wish" popoverTarget="sf-wishlist-panel" aria-label={`Add ${name} to wishlist`}>
        <Icon name="heart" size={20} />
      </button>
    </article>
  );
}
