import type { FulfilmentStatus, OrderStatus, Refund, ReturnReason } from "@/lib/order/types";

/** Customer-facing order states (Phase 3 naming). */
export const orderStatusLabels: Record<OrderStatus, string> = {
  pending_payment: "Payment pending", payment_under_review: "Payment under review", paid: "Payment confirmed",
  payment_failed: "Payment failed", payment_rejected: "Payment not received", expired: "Expired", cancelled: "Cancelled",
};

/** What the customer sees once an order is released for packing (Phase 4 plan, section 3). */
export const fulfilmentLabels: Record<FulfilmentStatus, string> = {
  packing: "Being packed", packed: "Being packed", dispatched: "Dispatched", in_transit: "In transit", out_for_delivery: "Out for delivery",
  delivered: "Delivered", delivery_failed: "Delivery attempt failed", returned_to_palace: "Returned to us",
};

/** One status for an order: its payment status until it's released, then where the parcel is. */
export function orderStage(order: { status: OrderStatus; fulfilmentStatus?: FulfilmentStatus | null }): { label: string; tone: string } {
  if (order.status === "paid" && order.fulfilmentStatus) {
    const tone = order.fulfilmentStatus === "delivered" ? "delivered" : order.fulfilmentStatus === "delivery_failed" || order.fulfilmentStatus === "returned_to_palace"
      ? "problem" : "moving";
    return { label: fulfilmentLabels[order.fulfilmentStatus], tone };
  }
  return { label: orderStatusLabels[order.status], tone: order.status };
}

export const returnReasonLabels: Record<ReturnReason, string> = {
  wrong_size: "Wrong size", not_as_described: "Not as described", damaged: "Damaged on arrival", changed_mind: "Changed my mind", other: "Other",
};

export const returnStatusLabels = { requested: "Requested", approved: "Approved", rejected: "Not accepted", picked_up: "Picked up", received: "Received" } as const;

/** Where a refund goes, in the customer's words. */
export function refundDestination(refund: Pick<Refund, "destination" | "instrument">) {
  if (refund.destination === "wallet") return "To your KuberanGold Wallet";
  if (refund.destination === "bank_transfer") return "By bank transfer";
  return refund.instrument ? "To your " + refund.instrument : "To your original payment method";
}

/** A failed attempt is Palace's to retry, so customers see it as still in progress. */
export function refundStatusLabel(refund: Pick<Refund, "status" | "destination">) {
  if (refund.status === "succeeded") return "Refunded";
  if (refund.destination === "bank_transfer") return "Transfer being arranged";
  return "Processing";
}
