export type PaymentMethod = "upi" | "card" | "netbanking" | "wallet" | "manual";
export type PaymentStatus = "started" | "pending" | "succeeded" | "failed" | "cancelled";
export type Payment = {
  reference: string; orderNumber: string; method: PaymentMethod; status: PaymentStatus; amount: string; instrument: string;
  failureReason?: string | null; createdAt: string; settledAt?: string | null; holdUntil?: string | null;
};
export type PaymentNextStep = { type: "redirect" | "qr" | "pending" | "failed" | "done"; url?: string | null; qrPayload?: string | null };
export type WalletOption = { available?: string | null; eligible: boolean; reason?: string | null };
export type Bank = { code: string; name: string; popular: boolean };
export type ManualPaymentDetails = { accountName: string; accountNumber: string; ifsc: string; bankName: string; branch?: string | null; upiId: string };
