import { Icon } from "@/components/ui/icon";
import type { CustomerOrder, FulfilmentStatus } from "@/lib/order/types";

type Step = { label: string; detail?: string; at?: string; state: "done" | "current" | "problem" | "upcoming" };
const when = (value: string) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const day = (value: string) => new Date(value + "T00:00:00+05:30").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const last = (order: CustomerOrder, ...types: string[]) => order.events.findLast((e) => types.includes(e.type));

/** The delivery journey after payment, in order; each fulfilment status sits at one of these steps. */
const journey: { label: string; events: string[] }[] = [
  { label: "Being packed", events: ["packed", "released_for_packing"] },
  { label: "Dispatched", events: ["dispatched"] },
  { label: "In transit", events: ["in_transit", "reattempt"] },
  { label: "Out for delivery", events: ["out_for_delivery"] },
  { label: "Delivered", events: ["delivered"] },
];
const position: Record<FulfilmentStatus, number> = {
  packing: 0, packed: 0, dispatched: 1, in_transit: 2, out_for_delivery: 3, delivered: 4, delivery_failed: 3, returned_to_palace: 3,
};

function fulfilmentSteps(order: CustomerOrder): Step[] {
  const status = order.fulfilmentStatus;
  if (!status) return journey.map((s) => ({ label: s.label, state: "upcoming" }));
  const at = position[status];
  const list: Step[] = journey.slice(0, status === "delivery_failed" || status === "returned_to_palace" ? at + 1 : journey.length).map((s, i) => {
    const event = last(order, ...s.events);
    const reached = i < at || (i === at && status === "delivered");
    const state: Step["state"] = reached ? "done" : i === at && status !== "delivery_failed" && status !== "returned_to_palace" ? "current" : i <= at ? "done" : "upcoming";
    const detail = i === 1 && order.shipment ? `${order.shipment.carrier} · ${order.shipment.trackingNumber}`
      : i === 4 && state !== "done" && order.shipment ? "Expected by " + day(order.shipment.expectedBy) : state !== "upcoming" ? event?.detail : undefined;
    return { label: s.label, at: state === "upcoming" ? undefined : event?.createdAt, detail, state };
  });
  if (status === "delivery_failed") {
    const failed = last(order, "delivery_failed");
    list.push({ label: "Delivery attempt failed", detail: (failed?.detail ?? "") + " We'll contact you to arrange another attempt.", at: failed?.createdAt, state: "problem" },
      { label: "Delivered", state: "upcoming" });
  }
  if (status === "returned_to_palace") {
    const back = last(order, "returned_to_palace");
    list.push({ label: "Returned to us", detail: back?.detail, at: back?.createdAt, state: "problem" });
  }
  return list;
}

/** Where the order stands, from placing it to delivery, with problems in red and what happens next. */
function steps(order: CustomerOrder): Step[] {
  const placed = last(order, "placed");
  const list: Step[] = [{ label: "Order placed", at: placed?.createdAt ?? order.placedAt, state: "done" }];
  const submitted = last(order, "payment_submitted");
  const confirmed = last(order, "payment_confirmed");
  switch (order.status) {
    case "pending_payment":
      list.push({ label: "Payment pending", detail: "Complete payment before your reservation ends.", state: "current" });
      break;
    case "payment_failed": {
      const failed = last(order, "payment_failed");
      list.push({ label: "Payment failed", detail: failed?.detail ?? "You can try again while your items are reserved.", at: failed?.createdAt, state: "problem" });
      break;
    }
    case "payment_under_review":
      list.push({ label: "Payment under review", detail: "We're checking our bank statement.", at: submitted?.createdAt, state: "current" });
      break;
    case "payment_rejected": {
      const rejected = last(order, "payment_rejected");
      if (submitted) list.push({ label: "Payment details received", at: submitted.createdAt, state: "done" });
      list.push({ label: "Payment not received", detail: rejected?.detail.replace(/^Payment not received: /, ""), at: rejected?.createdAt, state: "problem" });
      return list;
    }
    case "expired":
    case "cancelled": {
      if (confirmed) list.push({ label: "Payment confirmed", at: confirmed.createdAt, state: "done" });
      const closed = last(order, "expired", "replaced", "cancelled");
      list.push({ label: order.status === "expired" ? "Expired" : "Cancelled", detail: closed?.detail, at: closed?.createdAt, state: "problem" });
      return list;
    }
    case "paid":
      if (submitted) list.push({ label: "Payment details received", at: submitted.createdAt, state: "done" });
      list.push({ label: "Payment confirmed", at: confirmed?.createdAt, state: "done" });
      return [...list, ...fulfilmentSteps(order)];
  }
  list.push({ label: "Payment confirmed", state: "upcoming" }, { label: "Dispatched", state: "upcoming" }, { label: "Delivered", state: "upcoming" });
  return list;
}

export function OrderTimeline({ order }: { order: CustomerOrder }) {
  return <ol className="sf-timeline" aria-label="Order status">
    {steps(order).map((step, i) => <li key={i} className={"sf-timeline-step sf-timeline-step--" + step.state} aria-current={step.state === "current" ? "step" : undefined}>
      <span className="sf-timeline-dot">{step.state === "done" ? <Icon name="check" size={14} /> : step.state === "problem" ? <Icon name="close" size={14} /> : null}</span>
      <div><strong>{step.label}</strong>
        {step.at && <span className="sf-muted"> · {when(step.at)}</span>}
        {step.detail && <p>{step.detail}</p>}</div>
    </li>)}
  </ol>;
}
