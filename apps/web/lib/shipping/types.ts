export type DeliveryCheck = { pin: string; serviceable: boolean; fee?: string | null; ruleVersion: string };
export type DeliveryPin = { pin: string; fee: string; active: boolean; version: number; updatedBy: string; updatedAt: string };
export type DeliveryPinEvent = {
  eventType: "created" | "fee_changed" | "activated" | "deactivated" | "updated";
  previousFee?: string | null; fee: string; active: boolean; reason: string; staffEmail: string; occurredAt: string;
};
