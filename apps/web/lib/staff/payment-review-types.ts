export type ManualPaymentReview = {
  paymentReference: string; orderNumber: string; customerReference: string; customerName?: string | null; customerMobile: string;
  orderAmount: string; amountEntered: string; utr: string; paidOn: string; paidFrom?: string | null; submittedAt: string; overdue: boolean;
  decision?: "approved" | "rejected" | null; decidedBy?: string | null; decidedAt?: string | null; decisionReason?: string | null; amountReceived?: string | null;
};
export type PalaceSetting = { key: string; value: string; updatedBy?: string | null; updatedAt: string };
export type PalaceSettingEvent = { key: string; previous: string; value: string; reason: string; staffEmail: string; createdAt: string };
