"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { fetchPalaceApi, PalaceApiError, staffSessionCookie } from "@/lib/api/palace-api";

export type AccessFormState = { error?: string; saved?: string };
const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const failure = (error: unknown): AccessFormState => ({ error: error instanceof PalaceApiError ? error.message : "Palace could not save this change." });
const staffCall = <T = unknown>(path: string, method: string, body?: unknown) =>
  fetchPalaceApi<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) }, true);

/** Replaces the signed-in staff member's password; a temporary password must be replaced before anything else. */
export async function staffChangePassword(_: AccessFormState, data: FormData): Promise<AccessFormState> {
  const next = String(data.get("newPassword") ?? "");
  if (next !== String(data.get("confirm") ?? "")) return { error: "The new passwords don't match." };
  try {
    await staffCall("/staff-api/session/password", "PUT", { currentPassword: String(data.get("currentPassword") ?? ""), newPassword: next });
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401) {
      (await cookies()).delete(staffSessionCookie);
      redirect("/staff/sign-in");
    }
    return failure(error);
  }
  redirect("/staff?password=changed");
}

export async function staffSaveRole(_: AccessFormState, data: FormData): Promise<AccessFormState> {
  const id = text(data, "id");
  const body = { name: text(data, "name"), description: text(data, "description"), permissions: data.getAll("permission").map(String), reason: text(data, "reason") };
  let saved: { id: string };
  try {
    saved = await fetchPalaceApi<{ id: string }>(id ? "/staff-api/roles/" + id : "/staff-api/roles",
      { method: id ? "PUT" : "POST", body: JSON.stringify(body) }, true);
  } catch (error) {
    return failure(error);
  }
  redirect("/staff/roles/" + saved.id + "?saved=1");
}

export async function staffResetRole(_: AccessFormState, data: FormData): Promise<AccessFormState> {
  const id = text(data, "id");
  try {
    await staffCall(`/staff-api/roles/${id}/reset`, "POST", { reason: text(data, "reason") || "Reset to default" });
  } catch (error) {
    return failure(error);
  }
  redirect("/staff/roles/" + id + "?reset=1");
}

export async function staffDeleteRole(_: AccessFormState, data: FormData): Promise<AccessFormState> {
  try {
    await staffCall(`/staff-api/roles/${text(data, "id")}?reason=${encodeURIComponent(text(data, "reason") || "No longer needed")}`, "DELETE");
  } catch (error) {
    return failure(error);
  }
  redirect("/staff/roles?deleted=1");
}

export async function staffAddMember(_: AccessFormState, data: FormData): Promise<AccessFormState> {
  let added: { reference: string };
  try {
    added = await staffCall<{ reference: string }>("/staff-api/team", "POST", {
      email: text(data, "email"), fullName: text(data, "fullName"), roleId: text(data, "roleId") || null,
      temporaryPassword: String(data.get("temporaryPassword") ?? ""),
    });
  } catch (error) {
    return failure(error);
  }
  redirect(`/staff/team/${added.reference}?added=1`);
}

/** Row actions on Staff → Team: change role, deactivate or reactivate, reset password. */
export async function staffUpdateMember(_: AccessFormState, data: FormData): Promise<AccessFormState> {
  const reference = text(data, "reference");
  const intent = text(data, "intent");
  try {
    if (intent === "role") await staffCall(`/staff-api/team/${reference}/role`, "PUT", { roleId: text(data, "roleId") });
    else if (intent === "deactivate" || intent === "reactivate") await staffCall(`/staff-api/team/${reference}/active`, "PUT", { active: intent === "reactivate" });
    else if (intent === "password") await staffCall(`/staff-api/team/${reference}/password`, "POST", { temporaryPassword: String(data.get("temporaryPassword") ?? "") });
    else if (intent === "sign-out") await staffCall(`/staff-api/team/${reference}/sign-out`, "POST");
    else return { error: "Choose an action." };
  } catch (error) {
    return failure(error);
  }
  refresh();
  return { saved: intent === "role" ? "Role changed." : intent === "password" ? "Temporary password set. Their sessions have ended."
    : intent === "sign-out" ? "Signed out on every device. They can sign in again with their password."
    : intent === "deactivate" ? "Deactivated. Their sessions have ended." : "Reactivated." };
}

/** A staff member's Active switch. Deactivating signs them out everywhere; Palace always keeps one active Admin. */
export async function staffSetMemberActive(_: AccessFormState, data: FormData): Promise<AccessFormState> {
  const reference = text(data, "reference");
  const active = text(data, "active") === "true";
  try {
    await staffCall(`/staff-api/team/${reference}/active`, "PUT", { active });
  } catch (error) {
    return failure(error);
  }
  refresh();
  return { saved: `${text(data, "name") || reference} ${active ? "reactivated" : "deactivated. Their sessions have ended"}.` };
}

/** Edit staff member: the name, and the role when it can be changed (not your own, and only while active). */
export async function staffChangeMemberRole(_: AccessFormState, data: FormData): Promise<AccessFormState> {
  const reference = text(data, "reference");
  try {
    if (data.has("fullName") && text(data, "fullName") !== text(data, "currentName")) {
      await staffCall(`/staff-api/team/${reference}/name`, "PUT", { fullName: text(data, "fullName") });
    }
    if (data.has("roleId") && text(data, "roleId") !== text(data, "currentRole")) {
      await staffCall(`/staff-api/team/${reference}/role`, "PUT", { roleId: text(data, "roleId") });
    }
  } catch (error) {
    return failure(error);
  }
  redirect(`/staff/team/${reference}?saved=member`);
}
