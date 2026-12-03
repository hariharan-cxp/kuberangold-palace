import Link from "next/link";
import { BagLineControls } from "@/components/bag/bag-line-controls";
import { BagSummary } from "@/components/bag/bag-summary";
import { Icon } from "@/components/ui/icon";
import { fetchAsCustomer, hasCustomerSession } from "@/lib/account/customer-api";
import type { CustomerAddress } from "@/lib/account/types";
import { loadBag } from "@/lib/bag/bag-actions";
import { bagLineNotice } from "@/lib/bag/bag-notice";
import { formatPrice } from "@/lib/format/currency";
import { rememberedPin } from "@/lib/shipping/delivery-actions";
import { storeInfo } from "@/lib/shipping/store-info";

export const metadata = { title: "Shopping bag", robots: { index: false, follow: false } };

export default async function BagPage() {
  const [bag, signedIn, store] = await Promise.all([loadBag(), hasCustomerSession(), storeInfo()]);
  let pin = await rememberedPin();
  if (!pin && signedIn) {
    const addresses = await fetchAsCustomer<CustomerAddress[]>("/customer-api/addresses").catch(() => []);
    pin = addresses.find((address) => address.isDefault)?.pin ?? null;
  }
  const checkoutHref = signedIn ? "/checkout" : "/account/sign-in?next=/checkout";

  return <main className="sf-main sf-width sf-bag-page">
    <nav className="sf-breadcrumb" aria-label="Breadcrumb">
      <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Shopping bag</span>
    </nav>
    <h1 className="sf-page-title">Shopping bag{bag.count ? <span> ({bag.count} {bag.count === 1 ? "item" : "items"})</span> : null}</h1>
    {bag.lines.length === 0 ? (
      <div className="sf-empty">
        <Icon name="bag" size={44} />
        <p>Your bag is empty</p>
        <p className="sf-muted">Add a design you love and it will wait for you here.</p>
        <Link href="/shop" className="sf-button">Continue shopping</Link>
      </div>
    ) : <div className="sf-bag-layout">
      <ul className="sf-bag-lines">
        {bag.lines.map((line) => {
          const notice = bagLineNotice(line);
          return <li key={line.sku} className={line.status === "out_of_stock" || line.status === "unavailable" ? "sf-bag-line sf-bag-line--blocked" : "sf-bag-line"}>
            <Link href={"/shop/" + line.productSlug} className="sf-line-photo">
              {line.image ? <img src={line.image} alt={line.imageAlt ?? ""} /> : <Icon name="gem" size={36} />}
            </Link>
            <div className="sf-bag-line-body">
              <Link href={"/shop/" + line.productSlug}><h2>{line.name}</h2></Link>
              <p className="sf-muted">Size {line.size} · SKU {line.sku}</p>
              <p className="sf-bag-line-price"><strong>{formatPrice(line.unitPrice)}</strong>{line.quantity > 1 && <span className="sf-muted"> × {line.quantity} = {formatPrice(line.lineTotal)}</span>}</p>
              {notice && <p className={"sf-line-notice sf-line-notice--" + line.status}>{notice}</p>}
              <BagLineControls line={line} signedIn={signedIn} />
            </div>
          </li>;
        })}
      </ul>
      <BagSummary itemTotal={bag.itemTotal} count={bag.count} checkoutReady={bag.checkoutReady} initialPin={pin} checkoutHref={checkoutHref} freeAbove={store.freeDeliveryAbove ?? null} />
    </div>}
  </main>;
}
