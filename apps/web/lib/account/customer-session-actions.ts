"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";

export type SignInState = {
  mobile?: string;
  challengeId?: string;
  developmentOtp?: string;
  expiresAt?: number;
  resendAt?: number;
  error?: string;
};

const cookieName = "palace_customer";

export async function customerProfile() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    return await fetchPalaceApi<{ mobile: string }>("/customer-api/session", { headers: { Authorization: "Bearer " + token } });
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401) return null;
    throw error;
  }
}

export async function customerSignIn(previous: SignInState, data: FormData): Promise<SignInState> {
  const action = data.get("intent");
  if (action === "edit") return {};
  try {
    if (action === "verify") {
      const { token } = await fetchPalaceApi<{ token: string }>("/customer-api/session/otp/verify", {
        method: "POST",
        body: JSON.stringify({ challengeId: previous.challengeId, code: String(data.get("code") ?? "").trim() }),
      });
      (await cookies()).set(cookieName, token, {
        httpOnly: true, secure: process.env.PALACE_INSECURE_LOCAL_CUSTOMER_COOKIE !== "true" && process.env.NODE_ENV === "production",
        sameSite: "lax", path: "/", maxAge: 7 * 86400,
      });
    } else {
      const mobile = String(data.get("mobile") ?? previous.mobile ?? "").trim();
      const challenge = await fetchPalaceApi<{ challengeId: string; expiresInSeconds: number; resendAfterSeconds: number; developmentOtp?: string }>(
        "/customer-api/session/otp/request", { method: "POST", body: JSON.stringify({ mobile }) },
      );
      const issuedAt = Date.now();
      return {
        mobile, challengeId: challenge.challengeId, developmentOtp: challenge.developmentOtp,
        expiresAt: issuedAt + 1000 * challenge.expiresInSeconds, resendAt: issuedAt + 1000 * challenge.resendAfterSeconds,
      };
    }
  } catch (error) {
    return { ...previous, error: error instanceof PalaceApiError ? error.message : "Palace could not complete sign-in." };
  }
  redirect("/account");
}

export async function customerSignOut() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) await fetchPalaceApi("/customer-api/session", { method: "DELETE", headers: { Authorization: "Bearer " + token } });
  jar.delete(cookieName);
  redirect("/account/sign-in");
}
