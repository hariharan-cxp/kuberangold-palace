import Link from "next/link";
import { WishlistButton } from "@/components/product/wishlist-button";
import { Icon } from "@/components/ui/icon";

export type CardProduct = {
  /** Catalog slug; when present the heart saves to the wishlist. Homepage samples without one link to the wishlist. */
  slug?: string;
  href: string; name: string; image?: string; alt?: string;
  price: string; mrp?: string; tag?: string; note?: string;
};

export function ProductCard({ product, eager = false }: { product: CardProduct; eager?: boolean }) {
  const { slug, href, name, image, alt, price, mrp, tag, note } = product;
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
      {slug ? <WishlistButton slug={slug} name={name} className="sf-card-wish" />
        : <Link href="/wishlist" className="sf-card-wish" aria-label="View wishlist"><Icon name="heart" size={20} /></Link>}
    </article>
  );
}
