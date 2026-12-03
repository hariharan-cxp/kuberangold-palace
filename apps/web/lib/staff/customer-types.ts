/** A Palace customer as staff see it: masked mobile, order totals and the KuberanGold link outcome. totalSpent counts paid orders. */
export type StaffCustomerRow = {
  customerId: string; reference: string; fullName?: string | null; mobile: string; joinedAt: string; status: string; orderCount: number;
  kuberangoldCustomerId?: string | null; conflictingCustomerId?: string | null; attempts?: number | null; lastError?: string | null;
  checkedAt?: string | null; nextCheckAt?: string | null; totalSpent?: string; lastOrderAt?: string | null;
};
/** A saved address; the mobile on it is masked. label is "home" or "work". */
export type StaffCustomerAddress = {
  label: string; fullName: string; mobile: string; line1: string; line2: string; landmark?: string | null; city: string; state: string; pin: string; isDefault: boolean;
};
/** One customer for the staff customer page (GET /staff-api/customers/{reference}). */
export type StaffCustomerDetail = {
  customer: StaffCustomerRow; email?: string | null; addresses: StaffCustomerAddress[]; wishlistCount: number; returnCount: number;
  paidOrderCount: number; locked: boolean; lockedUntil?: string | null; passwordChangedAt?: string | null;
};
