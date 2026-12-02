import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

const origin = process.env.PALACE_API_URL ?? "http://127.0.0.1:8081";
export const sessionName = "palace_staff";

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit, staff = false): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body) headers.set("Content-Type", "application/json");
  if (staff) {
    const token = (await cookies()).get(sessionName)?.value;
    if (!token) throw new ApiError(401, "Sign in to Palace staff.");
    headers.set("Authorization", "Bearer " + token);
  }
  let response: Response;
  try {
    response = await fetch(origin + path, { ...init, headers, cache: "no-store" });
  } catch {
    throw new ApiError(503, "The Palace catalog service is temporarily unavailable.");
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(response.status, data?.detail ?? "Palace could not complete the request.");
  }
  return response.status === 204 ? undefined as T : response.json();
}

export async function pageData<T>(path: string, staff = false): Promise<T> {
  try {
    return await api<T>(path, undefined, staff);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && staff) redirect("/staff/sign-in");
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
