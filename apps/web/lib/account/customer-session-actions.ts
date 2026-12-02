"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { fetchPalaceApi, PalaceApiError } from "@/lib/api/palace-api";
import {
  cookieOptions, customerSessionCookie, deliveryPinCookie, fetchAsCustomer, guestBagCookie, safeNext,
} from "@/lib/account/customer-api";
import type { CustomerAccount } from "@/lib/account/types";

export type AuthFlow = "signup" | "signin" | "reset";
export type AuthStage = "mobile" | "otp" | "password" | "profile";
export type AuthState = {
  flow: AuthFlow;
  stage: AuthStage;
  mobile?: string;
  challengeId?: string;
  developmentOtp?: string;
  expiresAt?: number;
  resendAt?: number;
  next?: string;
  fullName?: string;
  email?: string;
  error?: string;
};
export type CustomerProfile = { mobile: string; fullName?: string | null; email?: string | null; hasPassword: boolean; profileComplete: boolean };

export async function customerProfile(): Promise<CustomerProfile | null> {
  const token = (await cookies()).get(customerSessionCookie)?.value;
  if (!token) return null;
  try {
    return await fetchPalaceApi<CustomerProfile>("/customer-api/session", { headers: { Authorization: "Bearer " + token } });
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401) return null;
    throw error;
  }
}

/** The My Palace summary, or null when signed out or the session expired. */
export async function customerAccount(): Promise<CustomerAccount | null> {
  if (!(await cookies()).get(customerSessionCookie)?.value) return null;
  try {
    return await fetchAsCustomer<CustomerAccount>("/customer-api/account");
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 401) return null;
    throw error;
  }
}

/** Stores a new session: ends any previous one (account switching) and merges the guest bag (rule D6). */
async function startSession(token: string) {
  const jar = await cookies();
  const previousToken = jar.get(customerSessionCookie)?.value;
  if (previousToken && previousToken !== token) {
    await fetchPalaceApi("/customer-api/session", { method: "DELETE", headers: { Authorization: "Bearer " + previousToken } }).catch(() => undefined);
  }
  jar.set(customerSessionCookie, token, cookieOptions(7));
  const guest = jar.get(guestBagCookie)?.value;
  const merged = await fetchPalaceApi("/bag-api/bag/merge", {
    method: "POST", headers: { Authorization: "Bearer " + token, ...(guest ? { "X-Palace-Bag": guest } : {}) },
  }).then(() => true, () => false);
  if (merged) jar.delete(guestBagCookie);
}

/** After OTP: what is still missing. Reset always sets a new password; others complete password, then profile. */
function stageAfterOtp(flow: AuthFlow, profile: CustomerProfile): AuthStage | null {
  if (flow === "reset" || !profile.hasPassword) return "password";
  return profile.profileComplete ? null : "profile";
}

/**
 * The step-by-step account flow: mobile number → OTP → create password → name and email.
 * Create account, OTP sign-in and Forgot password share it; each skips steps already done.
 */
export async function customerAccountStep(previous: AuthState, data: FormData): Promise<AuthState> {
  const intent = String(data.get("intent") ?? "");
  const next = safeNext(data.get("next") ?? previous.next);
  const base = { flow: previous.flow, next };
  const value = (key: string) => String(data.get(key) ?? "").trim();
  try {
    switch (intent) {
      case "edit":
        return { ...base, stage: "mobile", mobile: previous.mobile };
      case "skip":
        break;
      case "request":
      case "resend": {
        const mobile = value("mobile") || previous.mobile || "";
        const challenge = await fetchPalaceApi<{ challengeId: string; expiresInSeconds: number; resendAfterSeconds: number; developmentOtp?: string }>(
          "/customer-api/session/otp/request", { method: "POST", body: JSON.stringify({ mobile }) },
        );
        const issuedAt = Date.now();
        return {
          ...base, stage: "otp", mobile, challengeId: challenge.challengeId, developmentOtp: challenge.developmentOtp,
          expiresAt: issuedAt + 1000 * challenge.expiresInSeconds, resendAt: issuedAt + 1000 * challenge.resendAfterSeconds,
        };
      }
      case "verify": {
        const { token } = await fetchPalaceApi<{ token: string }>("/customer-api/session/otp/verify", {
          method: "POST", body: JSON.stringify({ challengeId: previous.challengeId, code: value("code") }),
        });
        await startSession(token);
        const profile = await fetchAsCustomer<CustomerProfile>("/customer-api/session");
        const stage = stageAfterOtp(previous.flow, profile);
        if (stage) return { ...base, stage, mobile: previous.mobile };
        break;
      }
      case "password": {
        const password = String(data.get("password") ?? "");
        if (password !== String(data.get("confirm") ?? "")) return { ...previous, next, error: "Passwords don't match." };
        await fetchAsCustomer("/customer-api/session/password", { method: "PUT", body: JSON.stringify({ password }) });
        if (previous.flow !== "reset") {
          const profile = await fetchAsCustomer<CustomerProfile>("/customer-api/session");
          if (!profile.profileComplete) return { ...base, stage: "profile", mobile: previous.mobile };
        }
        break;
      }
      case "profile":
        await fetchAsCustomer("/customer-api/session/profile", {
          method: "PUT", body: JSON.stringify({ fullName: value("fullName"), email: value("email") }),
        });
        break;
      default:
        return { ...previous, next, error: "Something went wrong. Start again." };
    }
  } catch (error) {
    // Keep what the shopper typed: the browser clears the form after every submission.
    return {
      ...previous, next, mobile: value("mobile") || previous.mobile, fullName: value("fullName"), email: value("email"),
      error: error instanceof PalaceApiError ? error.message : "Palace could not complete this step.",
    };
  }
  redirect(next);
}

export type PasswordSignInState = { error?: string; identifier?: string };

/** Sign in with a mobile number or email and password. */
export async function customerPasswordSignIn(previous: PasswordSignInState, data: FormData): Promise<PasswordSignInState> {
  const identifier = String(data.get("identifier") ?? "").trim();
  const next = safeNext(data.get("next"));
  try {
    const { token } = await fetchPalaceApi<{ token: string }>("/customer-api/session/password", {
      method: "POST", body: JSON.stringify({ identifier, password: String(data.get("password") ?? "") }),
    });
    await startSession(token);
  } catch (error) {
    return { identifier, error: error instanceof PalaceApiError ? error.message : "Palace could not sign you in." };
  }
  redirect(next);
}

export type ProfileFormState = { error?: string; saved?: boolean; fullName?: string; email?: string };

/** Account Settings: update name and email. */
export async function customerUpdateProfile(_: ProfileFormState, data: FormData): Promise<ProfileFormState> {
  const fullName = String(data.get("fullName") ?? ""), email = String(data.get("email") ?? "");
  try {
    await fetchAsCustomer("/customer-api/session/profile", { method: "PUT", body: JSON.stringify({ fullName, email }) });
  } catch (error) {
    // Keep what the shopper typed: the browser clears the form after every submission.
    return { fullName, email, error: error instanceof PalaceApiError ? error.message : "Palace could not save your profile." };
  }
  refresh();
  return { saved: true };
}

/** Ends the session and clears every account-scoped cookie, so the next shopper starts with an empty guest bag. */
export async function customerSignOut() {
  const jar = await cookies();
  const token = jar.get(customerSessionCookie)?.value;
  if (token) {
    await fetchPalaceApi("/customer-api/session", { method: "DELETE", headers: { Authorization: "Bearer " + token } }).catch(() => undefined);
  }
  jar.delete(customerSessionCookie);
  jar.delete(guestBagCookie);
  jar.delete(deliveryPinCookie);
  redirect("/account/sign-in");
}
