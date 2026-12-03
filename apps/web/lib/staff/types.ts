export type StaffMember = {
  email: string; reference: string; fullName?: string | null; roleId: string; roleName: string;
  admin: boolean; permissions: string[]; mustChangePassword: boolean;
};
export type StaffPermissionView = { key: string; group: string; label: string; adminOnly: boolean };
export type StaffRole = {
  id: string; name: string; description: string; admin: boolean; seeded: boolean; permissions: string[];
  changedFromDefault: boolean; staffCount: number; updatedBy?: string | null; updatedAt: string;
};
export type StaffRoleEvent = { type: "created" | "updated" | "reset" | "deleted"; permissions: string[]; reason: string; staffEmail?: string | null; createdAt: string };
export type StaffTeamMember = {
  reference: string; email: string; fullName?: string | null; roleId: string; roleName: string; admin: boolean;
  active: boolean; mustChangePassword: boolean; createdBy?: string | null; createdAt: string;
  /** The adder's name, when known. lastSignedInAt: null until they first sign in after it started being recorded. activeSessions: devices signed in now. */
  createdByName?: string | null; lastSignedInAt?: string | null; activeSessions?: number;
};
export type StaffMemberEvent = {
  type: "created" | "role_changed" | "deactivated" | "reactivated" | "password_reset" | "password_changed" | "renamed" | "signed_out";
  detail: string; actor: string; actorName?: string | null; createdAt: string;
};
