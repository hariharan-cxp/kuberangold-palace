/** A Palace customer as staff see it: masked mobile and the KuberanGold link outcome. */
export type StaffCustomerRow = {
  customerId: string; reference: string; fullName?: string | null; mobile: string; joinedAt: string; status: string; orderCount: number;
  kuberangoldCustomerId?: string | null; conflictingCustomerId?: string | null; attempts?: number | null; lastError?: string | null;
  checkedAt?: string | null; nextCheckAt?: string | null;
};
