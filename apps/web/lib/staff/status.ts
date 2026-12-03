import type { FulfilmentStatus, OrderReturn, OrderStatus, Refund } from "@/lib/order/types";
import { orderStatusLabels, returnStatusLabels } from "@/lib/order/order-labels";
import { staffFulfilmentLabels } from "@/lib/staff/order-labels";

/**
 * One wording and one tone for every status in the staff workspace (plan section 6), so the same state looks the same on every page.
 * success: done or live · warning: needs someone · info: moving along · critical: a problem · neutral: off or closed · accent: ready for the next step.
 */
export type Tone = "success" | "warning" | "critical" | "info" | "neutral" | "accent";
export type Status = { label: string; tone: Tone };

export const activeStatus = (active: boolean): Status => active ? { label: "Active", tone: "success" } : { label: "Inactive", tone: "neutral" };

export const productStatus = (status: string): Status =>
  status === "published" ? { label: "Published", tone: "success" } : status === "archived" ? { label: "Archived", tone: "neutral" } : { label: "Draft", tone: "warning" };

const orderTones: Record<OrderStatus, Tone> = {
  pending_payment: "warning", payment_under_review: "warning", paid: "accent", payment_failed: "critical", payment_rejected: "critical", expired: "neutral", cancelled: "neutral",
};
const fulfilmentTones: Record<FulfilmentStatus, Tone> = {
  packing: "warning", packed: "info", dispatched: "info", in_transit: "info", out_for_delivery: "info", delivered: "success",
  delivery_failed: "critical", returned_to_palace: "neutral",
};

/** An order's single status: its payment state until it's released, then where it is in fulfilment. */
export function orderStatus(order: { status: OrderStatus; fulfilmentStatus?: FulfilmentStatus | null }): Status {
  if (order.status === "paid" && order.fulfilmentStatus) return { label: staffFulfilmentLabels[order.fulfilmentStatus], tone: fulfilmentTones[order.fulfilmentStatus] };
  if (order.status === "paid") return { label: "Ready to release", tone: "accent" };
  return { label: orderStatusLabels[order.status], tone: orderTones[order.status] };
}
export const fulfilmentStatus = (status: FulfilmentStatus): Status => ({ label: staffFulfilmentLabels[status] ?? status, tone: fulfilmentTones[status] ?? "neutral" });

const returnTones: Record<OrderReturn["status"], Tone> = { requested: "warning", approved: "info", rejected: "neutral", picked_up: "info", received: "success" };
export const returnStatus = (status: OrderReturn["status"]): Status => ({ label: returnStatusLabels[status], tone: returnTones[status] });

export function refundStatus(refund: Pick<Refund, "status" | "destination">): Status {
  if (refund.status === "succeeded") return { label: "Refunded", tone: "success" };
  if (refund.status === "failed") return { label: "Failed", tone: "critical" };
  return refund.destination === "bank_transfer" ? { label: "Transfer to send", tone: "warning" } : { label: "Sending", tone: "info" };
}

export function paymentDecision(decision?: "approved" | "rejected" | null): Status {
  if (decision === "approved") return { label: "Approved", tone: "success" };
  if (decision === "rejected") return { label: "Rejected", tone: "critical" };
  return { label: "Awaiting verification", tone: "warning" };
}

export function paymentStatus(status: string): Status {
  const tones: Record<string, Status> = {
    succeeded: { label: "Succeeded", tone: "success" }, failed: { label: "Failed", tone: "critical" }, pending: { label: "Pending", tone: "warning" },
    started: { label: "Started", tone: "info" }, cancelled: { label: "Cancelled", tone: "neutral" },
  };
  return tones[status] ?? { label: status, tone: "neutral" };
}

export const linkStatuses: Record<string, Status> = {
  linked: { label: "Linked", tone: "success" }, no_match: { label: "No match", tone: "neutral" }, ineligible: { label: "Ineligible", tone: "warning" },
  retry_pending: { label: "Retry pending", tone: "info" }, conflict: { label: "Conflict", tone: "critical" }, not_checked: { label: "Not checked", tone: "neutral" },
};

export function staffMemberStatus(member: { active: boolean; mustChangePassword: boolean }): Status {
  if (!member.active) return { label: "Inactive", tone: "neutral" };
  return member.mustChangePassword ? { label: "Invited", tone: "warning" } : { label: "Active", tone: "success" };
}

/** Out at 0; Low at or below the product's own low-stock level (2 unless staff set another); otherwise In stock. */
export const stockStatus = (stock: number, lowStockAt = 2): Status => stock === 0 ? { label: "Out of stock", tone: "critical" }
  : stock <= lowStockAt ? { label: "Low", tone: "warning" } : { label: "In stock", tone: "success" };
