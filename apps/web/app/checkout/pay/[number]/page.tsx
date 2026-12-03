import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { HoldCountdown } from "@/components/checkout/hold-countdown";
import { LeavePaymentGuard } from "@/components/checkout/leave-payment-guard";
import { PaymentPanel } from "@/components/checkout/payment-panel";
import { PaymentPending } from "@/components/checkout/payment-pending";
import { Icon } from "@/components/ui/icon";
import { fetchAsCustomer } from "@/lib/account/customer-api";
import { customerAccount } from "@/lib/account/customer-session-actions";
import { PalaceApiError } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { orderStatusLabels } from "@/lib/order/order-labels";
import type { Bank, ManualPaymentDetails, Payment, WalletOption } from "@/lib/order/payment-types";
import type { CustomerOrder } from "@/lib/order/types";
import { palaceNow } from "@/lib/api/palace-clock";

export const metadata = { title: "Payment", robots: { index: false, follow: false } };

/**
 * The order's payment page: methods on the left, the chosen method in the middle, payment details and the
 * order on the right, and the reservation countdown at the bottom. A paid order goes to its confirmation.
 */
export default async function PaymentPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ payment?: string }> }) {
  const [{ number }, view] = await Promise.all([params, searchParams]);
  const account = await customerAccount();
  if (!account) redirect("/account/sign-in?next=/checkout/pay/" + encodeURIComponent(number));
  let order: CustomerOrder;
  try {
    order = await fetchAsCustomer<CustomerOrder>("/customer-api/orders/" + encodeURIComponent(number));
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 404) notFound();
    throw error;
  }
  if (order.status === "paid") redirect(`/account/orders/${order.number}?placed=1`);
  if (order.status === "payment_under_review" || order.status === "payment_rejected") redirect(`/account/orders/${order.number}`);
  const [payments, options] = await Promise.all([
    fetchAsCustomer<Payment[]>(`/customer-api/orders/${encodeURIComponent(order.number)}/payments`),
    fetchAsCustomer<{ banks: Bank[]; online: boolean; testMode: boolean; manual: ManualPaymentDetails | null; wallet: WalletOption | null }>("/customer-api/payment-options"),
  ]);
  const latest = (view.payment ? payments.find((p) => p.reference === view.payment) : undefined) ?? payments[0];
  const waiting = latest?.status === "pending";
  const failed = order.status === "payment_failed" && latest?.status === "failed";
  const open = (order.status === "pending_payment" || order.status === "payment_failed") && Boolean(order.reservedUntil);
  const ship = order.shippingAddress;
  const itemCount = order.lines.reduce((n, l) => n + l.quantity, 0);

  const summary = <>
    <section className="sf-pay-box" aria-labelledby="sf-pay-details">
      <h2 id="sf-pay-details">Payment details</h2>
      <dl className="sf-totals">
        <dt>Bag total ({itemCount} item{itemCount === 1 ? "" : "s"})</dt><dd>{formatPrice(order.itemTotal)}</dd>
        <dt>Delivery fee</dt><dd>{Number(order.deliveryFee) === 0 ? "Free" : formatPrice(order.deliveryFee)}</dd>
        <dt className="sf-totals-final">You pay</dt><dd className="sf-totals-final">{formatPrice(order.amountPayable)}</dd>
      </dl>
      {order.pricesIncludeTax && <p className="sf-muted sf-small">Inclusive of all taxes.</p>}
    </section>
    <section className="sf-pay-box" aria-labelledby="sf-pay-items">
      <h2 id="sf-pay-items">Order summary</h2>
      <ul className="sf-review-lines">{order.lines.map((line) => <li key={line.sku}>
        <span className="sf-line-photo">{line.image ? <img src={line.image} alt="" /> : <Icon name="gem" size={28} />}</span>
        <span><strong>{line.name}</strong><br /><span className="sf-muted">Size {line.size} · Qty {line.quantity}</span></span>
        <strong>{formatPrice(line.lineTotal)}</strong>
      </li>)}</ul>
    </section>
    <section className="sf-pay-box" aria-labelledby="sf-pay-delivery">
      <div className="sf-pay-box-head"><h2 id="sf-pay-delivery">Delivery details</h2>{open && !waiting && <Link href="/checkout">Change</Link>}</div>
      <p><strong>{ship.fullName}</strong> · {ship.mobile}<br />{ship.line1}, {ship.line2}, {ship.city}, {ship.state} {ship.pin}</p>
    </section>
  </>;

  return <main className="sf-main sf-width sf-checkout sf-pay">
    <nav className="sf-breadcrumb" aria-label="Breadcrumb">
      <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/bag">Shopping bag</Link>
      <span aria-hidden="true">/</span><span aria-current="page">Payment</span>
    </nav>
    <div className="sf-pay-head">
      <h1 className="sf-page-title"><Icon name="card" size={28} />Payment method</h1>
      <span className="sf-muted">Order <strong>{order.number}</strong> · {orderStatusLabels[order.status]}</span>
    </div>

    {order.status === "expired" && <div className="sf-checkout-alert sf-checkout-alert--error" role="alert">
      <Icon name="close" size={22} />
      <div><strong>This order has expired</strong>
        <p>{order.events.findLast((e) => e.type === "expired" || e.type === "replaced")?.detail ?? "Payment wasn't completed in time, so the items were released."}
          {order.events.some((e) => e.type === "refund_needed") ? " A payment arrived after that; we'll refund it to you." : " No money was taken."}</p>
        <Link href="/bag" className="sf-button sf-button--small">Back to bag</Link></div>
    </div>}
    {failed && !waiting && <div className="sf-checkout-alert sf-checkout-alert--error" role="alert">
      <Icon name="close" size={22} />
      <div><strong>{latest.failureReason ?? "Payment failed. No money was taken."}</strong>
        <p>Your items are still reserved. Try again with the same or another method.</p></div>
    </div>}

    <div className="sf-pay-layout">
      <div className="sf-pay-main">
        {waiting ? <PaymentPending wallet={latest.method === "wallet"} gatewayUrl={options.testMode ? "/checkout/test-gateway/" + latest.reference : undefined} />
          : open && (options.online || options.manual || options.wallet ? <PaymentPanel key={latest?.reference ?? "new"} orderNumber={order.number} amount={order.amountPayable}
              banks={options.banks} testMode={options.testMode} online={options.online} manual={options.manual} wallet={options.wallet}
              today={new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })} />
            : <p className="sf-muted">Online payment opens soon. Your items are reserved, but no payment is taken yet.</p>)}
      </div>
      <aside className="sf-pay-side">
        <details className="sf-pay-mobile-summary">
          <summary><span>You pay <strong>{formatPrice(order.amountPayable)}</strong></span><span>View details</span></summary>
          {summary}
        </details>
        <div className="sf-pay-desktop-summary">{summary}</div>
      </aside>
    </div>
    {/* Ask before leaving while the customer still has to pay; not once the bank is confirming or the order has ended. */}
    {open && !waiting && <LeavePaymentGuard key={latest?.reference ?? "new"} orderNumber={order.number} reservedUntil={order.reservedUntil!} />}
    {open && <div className="sf-hold-bar"><div className="sf-width"><Icon name="lock" size={18} />
      {waiting ? <span className="sf-hold">Your items stay reserved while your bank confirms</span> : <HoldCountdown until={order.reservedUntil!} serverNow={await palaceNow()} />}</div></div>}
  </main>;
}
