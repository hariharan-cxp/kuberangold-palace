import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

const origin = process.env.PALACE_API_URL ?? "http://127.0.0.1:8081";
export const staffSessionCookie = "palace_staff";

export class PalaceApiError extends Error {
  constructor(public readonly status: number, message: string, public readonly data?: unknown) {
    super(message);
  }
}

export async function fetchPalaceApi<T>(path: string, init?: RequestInit, staff = false): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body) headers.set("Content-Type", "application/json");
  if (staff) {
    const token = (await cookies()).get(staffSessionCookie)?.value;
    if (!token) throw new PalaceApiError(401, "Sign in to Palace staff.");
    headers.set("Authorization", "Bearer " + token);
  }
  let response: Response;
  try {
    response = await fetch(origin + path, { ...init, headers, cache: "no-store" });
  } catch {
    throw new PalaceApiError(503, "The Palace catalog service is temporarily unavailable.");
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new PalaceApiError(response.status, data?.detail ?? "Palace could not complete the request.", data);
  }
  return response.status === 204 ? undefined as T : response.json();
}

export async function fetchPageData<T>(path: string, staff = false): Promise<T> {
  try {
    return await fetchPalaceApi<T>(path, undefined, staff);
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401 && staff) redirect("/staff/sign-in");
    if (error instanceof PalaceApiError && error.status === 403 && staff) {
      redirect(error.message.startsWith("Set a new password") ? "/staff/password" : "/staff?denied=1");
    }
    if (error instanceof PalaceApiError && error.status === 404) notFound();
    throw error;
  }
}
