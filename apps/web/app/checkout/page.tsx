import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { fetchAsCustomer } from "@/lib/account/customer-api";
import { customerAccount } from "@/lib/account/customer-session-actions";
import type { CustomerAddress } from "@/lib/account/types";
import { fetchPalaceApi } from "@/lib/api/palace-api";
import { loadBag } from "@/lib/bag/bag-actions";
import { checkQuote, createQuote } from "@/lib/checkout/checkout-quotes";
import type { CheckoutQuote } from "@/lib/checkout/types";
import { formatPrice } from "@/lib/format/currency";
import type { DeliveryCheck } from "@/lib/shipping/types";

export const metadata = { title: "Checkout", robots: { index: false, follow: false } };

const uuid = /^[0-9a-f-]{36}$/;

/**
 * Checkout review. Every visit rechecks the quote in the URL; a stale quote is replaced by a fresh one
 * whose changes are listed, and the customer accepts the new total before continuing. Phase 2 stops
 * here: Continue to payment stays disabled until Phase 3.
 */
export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ quote?: string; address?: string }> }) {
  const [params, account] = await Promise.all([searchParams, customerAccount()]);
  if (!account) redirect("/account/sign-in?next=/checkout");
  const [bag, addresses] = await Promise.all([loadBag(), fetchAsCustomer<CustomerAddress[]>("/customer-api/addresses")]);
  if (bag.count === 0) redirect("/bag");
  const checks = await Promise.all(addresses.map((address) =>
    fetchPalaceApi<DeliveryCheck>("/catalog/delivery/" + address.pin).catch(() => null)));
  const deliverable = (address: CustomerAddress) => Boolean(checks[addresses.indexOf(address)]?.serviceable);

  let quote: CheckoutQuote | null = null;
  let stale: string[] = [];
  let problem: string | null = null;
  const requestedQuote = params.quote && uuid.test(params.quote) ? params.quote : undefined;
  const requestedAddress = params.address && uuid.test(params.address) ? params.address : undefined;

  if (requestedQuote && !requestedAddress) {
    const check = await checkQuote(requestedQuote);
    if (check && !check.stale) quote = check.quote;
    else if (check) {
      const fresh = await createQuote(check.quote.address.id!, requestedQuote);
      if ("quote" in fresh) { quote = fresh.quote; stale = check.reasons; }
      else problem = fresh.error;
    }
  }
  if (!quote && !problem) {
    const address = addresses.find((item) => item.id === requestedAddress)
      ?? addresses.find((item) => item.isDefault && deliverable(item)) ?? addresses.find(deliverable);
    if (address) {
      const created = await createQuote(address.id!, requestedQuote);
      if ("quote" in created) redirect("/checkout?quote=" + created.quote.id);
      problem = created.error;
    }
  }
  const selectedAddress = quote?.address.id ?? requestedAddress;
  const changed = stale.length > 0 || (quote?.changes.length ?? 0) > 0;

  return <main className="sf-main sf-width sf-checkout">
    <nav className="sf-breadcrumb" aria-label="Breadcrumb">
      <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/bag">Shopping bag</Link>
      <span aria-hidden="true">/</span><span aria-current="page">Checkout</span>
    </nav>
    <h1 className="sf-page-title">Checkout</h1>

    {changed && quote && <div className="sf-checkout-alert" role="alert">
      <Icon name="returns" size={22} />
      <div>
        <strong>Your total changed</strong>
        <ul>{[...new Set([...quote.changes, ...(quote.changes.length ? [] : stale)])].map((text) => <li key={text}>{text}</li>)}</ul>
        <Link href={"/checkout?quote=" + quote.id} className="sf-button sf-button--small">Accept updated total</Link>
      </div>
    </div>}
    {problem && <div className="sf-checkout-alert sf-checkout-alert--error" role="alert">
      <Icon name="close" size={22} />
      <div><strong>{problem}</strong>
        <p><Link href="/bag">Review your bag</Link> or choose another address below.</p></div>
    </div>}

    <div className="sf-checkout-layout">
      <div className="sf-checkout-steps">
        <section className="sf-checkout-step" aria-labelledby="sf-step-address">
          <h2 id="sf-step-address"><span>1</span>Delivery address</h2>
          {addresses.length === 0 ? <div className="sf-empty">
            <p>Add a delivery address</p>
            <p className="sf-muted">We need your address and PIN code to work out the delivery fee.</p>
            <Link href="/account/addresses?new=1&next=/checkout" className="sf-button">Add address</Link>
          </div> : <ul className="sf-checkout-addresses">
            {addresses.map((address) => {
              const ok = deliverable(address);
              const selected = address.id === selectedAddress;
              const body = <>
                <span className="sf-radio" aria-hidden="true" />
                <span><strong>{address.fullName}</strong>{address.isDefault && <span className="sf-badge">Default</span>}<br />
                  {address.line1}, {address.line2}, {address.city}, {address.state} {address.pin}
                  {!ok && <span className="sf-pin-result sf-pin-result--no">We don&apos;t deliver to this PIN code yet.</span>}</span>
              </>;
              return <li key={address.id}>
                {ok ? <Link href={"/checkout?address=" + address.id} className="sf-address-option" aria-current={selected ? "true" : undefined}>{body}</Link>
                  : <span className="sf-address-option sf-address-option--disabled" aria-disabled="true">{body}</span>}
              </li>;
            })}
            <li><Link href="/account/addresses?new=1&next=/checkout" className="sf-text-button"><Icon name="plus" size={16} />Add new address</Link></li>
          </ul>}
        </section>

        <section className="sf-checkout-step" aria-labelledby="sf-step-review">
          <h2 id="sf-step-review"><span>2</span>Review your order</h2>
          <ul className="sf-review-lines">
            {(quote?.lines ?? bag.lines.map((line) => ({ ...line, productSlug: line.productSlug }))).map((line) => {
              const image = bag.lines.find((item) => item.sku === line.sku)?.image;
              return <li key={line.sku}>
                <span className="sf-line-photo">{image ? <img src={image} alt="" /> : <Icon name="gem" size={28} />}</span>
                <span><strong>{line.name}</strong><br /><span className="sf-muted">Size {line.size} · Qty {line.quantity}</span></span>
                <strong>{formatPrice(line.lineTotal)}</strong>
              </li>;
            })}
          </ul>
          <Link href="/bag" className="sf-text-button">Edit bag</Link>
        </section>

        <section className="sf-checkout-step sf-checkout-step--muted" aria-labelledby="sf-step-payment">
          <h2 id="sf-step-payment"><span>3</span>Payment</h2>
          <p className="sf-muted">Online payment opens soon. Your order is not placed and no payment is taken on this page.</p>
        </section>
      </div>

      <aside className="sf-summary sf-checkout-summary" aria-labelledby="sf-checkout-summary-title">
        <h2 id="sf-checkout-summary-title">Order summary</h2>
        {quote ? <>
          <dl className="sf-totals">
            <dt>Item total</dt><dd>{formatPrice(quote.itemTotal)}</dd>
            <dt>Delivery fee</dt><dd>{Number(quote.deliveryFee) === 0 ? "Free" : formatPrice(quote.deliveryFee)}</dd>
            <dt className="sf-totals-final">Amount payable</dt><dd className="sf-totals-final">{formatPrice(quote.amountPayable)}</dd>
          </dl>
          <p className="sf-muted sf-small">{quote.pricesIncludeTax ? "Inclusive of all taxes. " : ""}Delivering to PIN code {quote.address.pin}.
            {" "}This total is held until {new Date(quote.expiresAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}.</p>
        </> : <p className="sf-muted">Add a deliverable address to see your total.</p>}
        <button type="button" className="sf-button sf-button--block" disabled><Icon name="lock" size={18} />Continue to payment</button>
        <p className="sf-muted sf-small">Online payment opens soon.</p>
        {quote && <div className="sf-sticky-total" aria-hidden="true">
          <span><small>Amount payable</small><strong>{formatPrice(quote.amountPayable)}</strong></span>
          <span className="sf-button" aria-disabled="true">Continue to payment</span>
        </div>}
      </aside>
    </div>
  </main>;
}
