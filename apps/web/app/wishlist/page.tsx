import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountEmpty } from "@/components/account/account-empty";
import { AccountNav } from "@/components/account/account-nav";
import { AddToBagButton } from "@/components/bag/add-to-bag-button";
import { Icon } from "@/components/ui/icon";
import { fetchAsCustomer } from "@/lib/account/customer-api";
import { customerAccount } from "@/lib/account/customer-session-actions";
import type { WishlistItem } from "@/lib/account/types";
import { customerRemoveFromWishlist } from "@/lib/account/wishlist-actions";
import { formatPrice } from "@/lib/format/currency";

export const metadata = { title: "Wishlist", robots: { index: false, follow: false } };

export default async function WishlistPage() {
  const account = await customerAccount();
  if (!account) redirect("/account/sign-in?next=/wishlist");
  const items = await fetchAsCustomer<WishlistItem[]>("/customer-api/wishlist");

  return <main className="sf-main sf-width sf-account">
    <div className="sf-account-layout">
      <AccountNav account={account} current="wishlist" />
      <section className="sf-account-main" aria-labelledby="sf-wishlist-title">
        <h1 id="sf-wishlist-title">My Wishlist{items.length ? ` (${items.length})` : ""}</h1>
        {items.length === 0 ? <AccountEmpty title="Your wishlist is empty!" text="Tap the heart on any design to save it." /> : <ul className="sf-wishlist-grid">
          {items.map(({ slug, name, product }) => {
            const image = product?.details.media[0];
            const variants = product?.variants ?? [];
            const prices = variants.map((variant) => Number(variant.price));
            const available = variants.filter((variant) => variant.available);
            return <li key={slug} className="sf-wishlist-item">
              <Link href={"/shop/" + slug} className="sf-line-photo sf-wishlist-photo">
                {image ? <img src={image.url} alt={image.alt} /> : <Icon name="gem" size={40} />}
              </Link>
              <Link href={"/shop/" + slug}><h2>{name}</h2></Link>
              {!product ? <p className="sf-line-notice sf-line-notice--unavailable">No longer available</p>
                : <p className="sf-wishlist-price">{new Set(prices).size > 1 ? "From " : ""}{formatPrice(String(Math.min(...prices)))}</p>}
              <div className="sf-wishlist-actions">
                {product && variants.length === 1 && <AddToBagButton sku={variants[0].sku} available={variants[0].available} className="sf-button sf-button--small" />}
                {product && variants.length > 1 && (available.length
                  ? <Link href={"/shop/" + slug} className="sf-button sf-button--small">Choose size</Link>
                  : <span className="sf-line-notice sf-line-notice--out_of_stock">Out of stock</span>)}
                <form action={customerRemoveFromWishlist}>
                  <input type="hidden" name="slug" value={slug} />
                  <button className="sf-text-button"><Icon name="trash" size={16} />Remove</button>
                </form>
              </div>
            </li>;
          })}
        </ul>}
      </section>
    </div>
  </main>;
}
