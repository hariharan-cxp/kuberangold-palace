import type { CustomerAddress } from "@/lib/account/types";

export type OrderStatus = "pending_payment" | "payment_under_review" | "paid" | "payment_failed" | "payment_rejected" | "expired" | "cancelled";
export type CustomerOrder = {
  number: string; status: OrderStatus; placedAt: string; reservedUntil?: string | null;
  itemTotal: string; deliveryFee: string; taxTotal: string; pricesIncludeTax: boolean; amountPayable: string;
  shippingAddress: CustomerAddress; billingAddress: CustomerAddress;
  lines: { sku: string; productSlug: string; name: string; size: string; image?: string | null; unitPrice: string; quantity: number; lineTotal: string }[];
  events: { type: string; detail: string; createdAt: string }[];
  releasedAt?: string | null;
  fulfilmentStatus?: FulfilmentStatus | null; shipment?: Shipment | null; invoiceNumber?: string | null; deliveredAt?: string | null; hasUpdate: boolean;
  cancellable: boolean; returnUntil?: string | null; returnable: Record<string, number>; refunds: Refund[]; returns: OrderReturn[]; cancelledAt?: string | null;
};
export type FulfilmentStatus = "packing" | "packed" | "dispatched" | "in_transit" | "out_for_delivery" | "delivered" | "delivery_failed" | "returned_to_palace";
export type Shipment = { reference: string; carrier: string; trackingNumber: string; trackingUrl?: string | null; expectedBy: string; dispatchedAt: string };
export type Refund = {
  reference: string; paymentReference: string; paymentMethod: string; instrument: string; amount: string; destination: "gateway" | "wallet" | "bank_transfer";
  status: "pending" | "succeeded" | "failed"; source: "cancellation" | "returned_to_palace" | "return" | "late_payment"; reason: string;
  providerReference?: string | null; failureReason?: string | null; attempts: number; createdAt: string; settledAt?: string | null; orderNumber: string;
  returnReference?: string | null;
};
export type ReturnReason = "wrong_size" | "not_as_described" | "damaged" | "changed_mind" | "other";
export type OrderReturn = {
  reference: string; orderNumber: string; status: "requested" | "approved" | "rejected" | "picked_up" | "received"; reason: ReturnReason; note?: string | null;
  rejectionReason?: string | null; requestedAt: string; decidedAt?: string | null; decidedBy?: string | null; pickedUpAt?: string | null; receivedAt?: string | null;
  inspectedBy?: string | null; amount: string; creditNoteNumber?: string | null; refundReference?: string | null; refundStatus?: Refund["status"] | null;
  customerName?: string | null; customerReference?: string | null;
  lines: { sku: string; name: string; size: string; image?: string | null; quantity: number; unitPrice: string; disposition?: "restock" | "write_off" | null; dispositionReason?: string | null }[];
};
export type TaxLine = { description: string; sku?: string | null; hsn: string; quantity: number; unitPrice: string; total: string; taxableValue: string;
  cgst: string; sgst: string; igst: string; huids?: string[] };
export type TaxParty = { fullName?: string; line1?: string; line2?: string; city?: string; state?: string; pin?: string; mobile?: string };
export type TaxSnapshot = {
  orderNumber: string; orderDate?: string; invoiceNumber?: string; reason?: string;
  seller: { legalName: string; address: string; state: string; gstin: string; pan?: string };
  billing: TaxParty; shipping?: TaxParty; placeOfSupply: string; intraState: boolean; hsn: string; gstRate: string; lines: TaxLine[];
  totals: { taxableValue: string; cgst: string; sgst: string; igst: string; total: string };
};
export type InvoiceView = { number: string; issuedAt: string; snapshot: TaxSnapshot;
  creditNotes: { number: string; returnReference?: string | null; issuedAt: string; snapshot: TaxSnapshot }[] };
export type OrderSummary = { number: string; status: OrderStatus; placedAt: string; reservedUntil?: string | null; amountPayable: string; itemCount: number; images: string[];
  names: string[]; releasedAt?: string | null; fulfilmentStatus?: FulfilmentStatus | null; hasUpdate: boolean;
};
