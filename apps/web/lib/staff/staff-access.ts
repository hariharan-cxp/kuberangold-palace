import { redirect } from "next/navigation";
import { cache } from "react";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";
import type { StaffMember } from "@/lib/staff/types";

/** The signed-in staff member for this request, or null. Read once per request. */
export const currentStaff = cache(async (): Promise<StaffMember | null> => {
  try {
    return await fetchPalaceApi<StaffMember>("/staff-api/session", undefined, true);
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401) return null;
    throw error;
  }
});

export const can = (member: StaffMember, permission: string) => member.admin || member.permissions.includes(permission);

/**
 * Guards a staff page (any one of the given permissions): signed out goes to sign-in, a temporary password goes to Change password, and a
 * missing permission goes to the overview with a notice. The API checks permissions again on every call.
 */
export async function requireStaffPage(...anyOf: string[]): Promise<StaffMember> {
  const member = await currentStaff();
  if (!member) redirect("/staff/sign-in");
  if (member.mustChangePassword) redirect("/staff/password");
  if (anyOf.length > 0 && !anyOf.some((permission) => can(member, permission))) redirect("/staff?denied=1");
  return member;
}
