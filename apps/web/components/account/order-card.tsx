import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { formatPrice } from "@/lib/format/currency";
import { orderStage } from "@/lib/order/order-labels";
import type { OrderSummary } from "@/lib/order/types";

const day = (value: string) => new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

/** One order in My Orders: number, date, photos, total and where it stands. */
/** now: the database clock (palaceNow), which set reservedUntil. */
export function OrderCard({ order, now }: { order: OrderSummary; now: number }) {
  const payable = (order.status === "pending_payment" || order.status === "payment_failed") && order.reservedUntil && new Date(order.reservedUntil).getTime() > now;
  const stage = orderStage(order);
  const more = order.names.length - 1;
  return <article className="sf-order-card">
    <header>
      <div><strong>Order {order.number}</strong><span className="sf-muted">Ordered on {day(order.placedAt)}</span></div>
      <span className="sf-order-card-status">{order.hasUpdate && <span className="sf-new-update">New update</span>}
        <span className={"sf-status sf-status--" + stage.tone}>{stage.label}</span></span>
    </header>
    <div className="sf-order-card-body">
      <span className="sf-order-card-photos">{order.images.length ? order.images.slice(0, 3).map((src, i) => <img key={i} src={src} alt="" />)
        : <span className="sf-line-photo"><Icon name="gem" size={26} /></span>}</span>
      <p>{order.names[0] ?? "Order"}{more > 0 && <span className="sf-muted"> and {more} more item{more === 1 ? "" : "s"}</span>}
        <br /><span className="sf-muted">{order.itemCount} item{order.itemCount === 1 ? "" : "s"}</span></p>
      <strong className="sf-order-card-total">{formatPrice(order.amountPayable)}</strong>
    </div>
    <footer>
      {payable && <Link href={"/checkout/pay/" + order.number} className="sf-button sf-button--small">Pay now</Link>}
      <Link href={"/account/orders/" + order.number} className="sf-text-button">View details<Icon name="chevronRight" size={16} /></Link>
    </footer>
  </article>;
}
