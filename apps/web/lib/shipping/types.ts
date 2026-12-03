export type DeliveryCheck = { pin: string; serviceable: boolean; fee?: string | null; ruleVersion: string };
/** area: optional place name. orderCount: orders placed to this PIN code. updatedByName: who last changed it, when known. */
export type DeliveryPin = {
  pin: string; fee: string; active: boolean; version: number; updatedBy: string; updatedAt: string;
  area?: string; orderCount?: number; updatedByName?: string | null;
};
export type DeliveryPinEvent = {
  eventType: "created" | "fee_changed" | "activated" | "deactivated" | "updated" | "area_changed";
  previousFee?: string | null; fee: string; active: boolean; reason: string; staffEmail: string; occurredAt: string;
};
/** Staff "Check a PIN code". decidedBy: listed (own active rule), blocked (own rule, inactive), fallback (* rule), none. */
export type PinLookup = {
  pin: string; serviceable: boolean; fee?: string | null; decidedBy: "listed" | "blocked" | "fallback" | "none"; area: string;
  orderCount: number; freeDeliveryAbove?: string | null;
};
export type BulkPinResult = { added: string[]; alreadyListed: string[] };
/** GET /catalog/store-info: blank settings are null. */
export type StoreInfo = { freeDeliveryAbove?: string | null; supportPhone?: string | null; whatsapp?: string | null; supportEmail?: string | null; hours?: string | null };
