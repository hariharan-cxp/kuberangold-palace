import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AccountNav } from "@/components/account/account-nav";
import { CancelOrderForm } from "@/components/account/cancel-order-form";
import { OrderRefunds, OrderReturns } from "@/components/account/order-after-sales";
import { OrderTimeline } from "@/components/account/order-timeline";
import { ReturnRequestForm } from "@/components/account/return-request-form";
import { ShipmentCard } from "@/components/account/shipment-card";
import { Icon } from "@/components/ui/icon";
import { fetchAsCustomer } from "@/lib/account/customer-api";
import { customerAccount } from "@/lib/account/customer-session-actions";
import { PalaceApiError } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { addressTypeLabels } from "@/lib/account/types";
import { orderStage, orderStatusLabels, refundDestination } from "@/lib/order/order-labels";
import type { Payment } from "@/lib/order/payment-types";
import type { CustomerOrder } from "@/lib/order/types";
import { palaceNow } from "@/lib/api/palace-clock";

export const metadata = { title: "Order details", robots: { index: false, follow: false } };
const day = (value: string) => new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const methodLabel = { upi: "UPI", card: "Card", netbanking: "Net Banking", wallet: "KuberanGold Wallet", manual: "Manual payment" } as const;

/** Order details with the status timeline, and the "Thank you" confirmation after payment (?placed=1). */
export default async function OrderDetailsPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ placed?: string; submitted?: string; cancelled?: string; returned?: string }> }) {
  const [{ number }, view, account] = await Promise.all([params, searchParams, customerAccount()]);
  if (!account) redirect("/account/sign-in?next=/account/orders/" + encodeURIComponent(number));
  let order: CustomerOrder;
  try {
    order = await fetchAsCustomer<CustomerOrder>("/customer-api/orders/" + encodeURIComponent(number));
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 404) notFound();
    throw error;
  }
  const payments = await fetchAsCustomer<Payment[]>(`/customer-api/orders/${encodeURIComponent(order.number)}/payments`);
  const paid = payments.find((p) => p.status === "succeeded");
  const payable = (order.status === "pending_payment" || order.status === "payment_failed") && order.reservedUntil;
  const ship = order.shippingAddress, bill = order.billingAddress;
  const stage = orderStage(order);
  const openReturn = order.returns.some((r) => ["requested", "approved", "picked_up"].includes(r.status));
  const canReturn = order.returnUntil && !openReturn && Object.values(order.returnable).some((n) => n > 0);
  const now = await palaceNow(); // The database's clock, which set reservedUntil and returnUntil.
  const daysLeft = order.returnUntil ? Math.max(1, Math.ceil((new Date(order.returnUntil).getTime() - now) / 864e5)) : 0;
  return <main className="sf-main sf-width sf-account">
    <div className="sf-account-layout">
      <AccountNav account={account} current="orders" />
      <section className="sf-account-main sf-order" aria-labelledby="sf-order-title">
        {view.placed && order.status === "paid" && <div className="sf-order-placed" role="status">
          <span className="sf-order-placed-mark"><Icon name="check" size={30} /></span>
          <div><h2>Thank you! Your order is placed</h2>
            <p>We&apos;ve received your payment for order <strong>{order.number}</strong>. We&apos;ll let you know when it&apos;s packed and on its way.</p></div>
        </div>}
        {order.status === "payment_under_review" && <div className="sf-order-placed sf-order-placed--review" role="status">
          <span className="sf-order-placed-mark"><Icon name="transfer" size={26} /></span>
          <div><h2>{view.submitted ? "We've received your payment details" : "Payment under review"}</h2>
            <p>We&apos;ll confirm your payment after checking our bank statement. Your items are reserved for you until then.</p></div>
        </div>}
        {order.status === "payment_rejected" && <div className="sf-checkout-alert sf-checkout-alert--error" role="alert">
          <Icon name="close" size={22} />
          <div><strong>Payment not received</strong>
            <p>{order.events.findLast((e) => e.type === "payment_rejected")?.detail.replace(/^Payment not received: /, "") ?? "We couldn't find your payment."} The items have been released.
              If you did pay, contact us with your transaction reference.</p>
            <Link href="/bag" className="sf-button sf-button--small">Back to bag</Link></div>
        </div>}
        {view.cancelled && order.status === "cancelled" && <div className="sf-order-placed sf-order-placed--review" role="status">
          <span className="sf-order-placed-mark"><Icon name="returns" size={26} /></span>
          <div><h2>Your order is cancelled</h2><p>Your refund has started. You can follow it below.</p></div>
        </div>}
        {view.returned && <div className="sf-order-placed sf-order-placed--review" role="status">
          <span className="sf-order-placed-mark"><Icon name="returns" size={26} /></span>
          <div><h2>Return {view.returned} requested</h2><p>We&apos;ll review it within one working day and arrange a free pickup.</p></div>
        </div>}
        <p><Link href="/account/orders" className="sf-text-button"><Icon name="chevronLeft" size={16} />My Orders</Link></p>
        <div className="sf-order-head">
          <h1 id="sf-order-title">Order {order.number}</h1>
          <span className={"sf-status sf-status--" + stage.tone}>{stage.label}</span>
        </div>
        <p className="sf-muted">Ordered on {day(order.placedAt)}</p>
        {(order.cancellable && paid || order.invoiceNumber) && <div className="sf-order-actions">
          {order.invoiceNumber && <Link href={`/account/orders/${order.number}/invoice`} className="sf-button sf-button--outline sf-button--small">Download invoice</Link>}
          {order.cancellable && paid && <CancelOrderForm number={order.number} amount={paid.amount} destination={refundDestination({
            destination: paid.method === "wallet" ? "wallet" : paid.method === "manual" ? "bank_transfer" : "gateway", instrument: paid.instrument })} />}
        </div>}
        {canReturn && <ReturnRequestForm order={order} daysLeft={daysLeft} />}
        {payable && new Date(order.reservedUntil!).getTime() > now && <Link href={"/checkout/pay/" + order.number} className="sf-button">Pay now</Link>}
        <OrderTimeline order={order} />
        {order.shipment && order.status === "paid" && <ShipmentCard shipment={order.shipment} delivered={order.fulfilmentStatus === "delivered"} />}
        <OrderRefunds refunds={order.refunds} />
        <OrderReturns returns={order.returns} refunds={order.refunds} />
        <ul className="sf-review-lines">{order.lines.map((line) => <li key={line.sku}>
          <span className="sf-line-photo">{line.image ? <img src={line.image} alt="" /> : <Icon name="gem" size={28} />}</span>
          <span><Link href={"/product/" + line.productSlug}><strong>{line.name}</strong></Link><br /><span className="sf-muted">Size {line.size} · Qty {line.quantity}</span></span>
          <strong>{formatPrice(line.lineTotal)}</strong>
        </li>)}</ul>
        <div className="sf-order-grid">
          <section><h2>Shipping address</h2><p><strong>{ship.fullName}</strong><span className="sf-badge sf-badge--type">{addressTypeLabels[ship.addressType ?? "home"]}</span> · {ship.mobile}<br />{ship.line1}, {ship.line2}, {ship.city}, {ship.state} {ship.pin}</p></section>
          <section><h2>Billing address</h2><p><strong>{bill.fullName}</strong><br />{bill.line1}, {bill.line2}, {bill.city}, {bill.state} {bill.pin}</p></section>
          <section><h2>Payment</h2><p>{(() => { const shown = paid ?? payments.find((p) => p.method === "manual");
            return shown ? <>{methodLabel[shown.method]} · {shown.instrument}<br /><span className="sf-muted">{shown.reference} · {orderStatusLabels[order.status]}</span></> : orderStatusLabels[order.status]; })()}</p></section>
          <section><h2>Price details</h2><dl className="sf-totals">
            <dt>Item total</dt><dd>{formatPrice(order.itemTotal)}</dd>
            <dt>Delivery fee</dt><dd>{Number(order.deliveryFee) === 0 ? "Free" : formatPrice(order.deliveryFee)}</dd>
            <dt className="sf-totals-final">Order total</dt><dd className="sf-totals-final">{formatPrice(order.amountPayable)}</dd>
          </dl></section>
        </div>
      </section>
    </div>
  </main>;
}
