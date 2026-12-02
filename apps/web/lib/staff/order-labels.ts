/** Staff wording for order events, payment methods and stock movement kinds on the order page. */
export const orderEventLabels: Record<string, string> = {
  placed: "Order placed", payment_started: "Payment started", payment_confirmed: "Payment confirmed", payment_failed: "Payment failed",
  payment_submitted: "Manual payment submitted", payment_rejected: "Payment not received", expired: "Expired", replaced: "Replaced by a new checkout",
  cancelled: "Cancelled", released_for_packing: "Released for packing", note: "Note",
  packed: "Packed", dispatched: "Dispatched", in_transit: "In transit", out_for_delivery: "Out for delivery", delivered: "Delivered",
  delivery_failed: "Delivery failed", reattempt: "Reattempt", returned_to_palace: "Returned to Palace", refunded: "Refunded",
  return_requested: "Return requested", return_approved: "Return approved", return_rejected: "Return rejected", return_picked_up: "Return picked up",
  return_received: "Return received",
};
export const staffFulfilmentLabels: Record<string, string> = {
  packing: "Ready to pack", packed: "Ready to dispatch", dispatched: "Dispatched", in_transit: "In transit", out_for_delivery: "Out for delivery",
  delivered: "Delivered", delivery_failed: "Delivery failed", returned_to_palace: "Returned to Palace",
};
export const refundSourceLabels: Record<string, string> = {
  cancellation: "Cancellation", returned_to_palace: "Returned undelivered", return: "Customer return", late_payment: "Late or duplicate payment",
};
export const refundDestinationLabels: Record<string, string> = { gateway: "Payment gateway", wallet: "KuberanGold Wallet", bank_transfer: "Bank transfer" };
export const paymentMethodLabels: Record<string, string> = { upi: "UPI", card: "Card", netbanking: "Net Banking", wallet: "KuberanGold Wallet", manual: "Manual payment" };
export const paymentStatusLabels: Record<string, string> = {
  started: "Started", pending: "Pending", succeeded: "Succeeded", failed: "Failed", cancelled: "Cancelled",
};
