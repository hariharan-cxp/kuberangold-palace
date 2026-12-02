"use client";

import { useActionState } from "react";
import { customerUpdateProfile } from "@/lib/account/customer-session-actions";

/** Account Settings: the shopper's name and email. */
export function ProfileForm({ fullName, email }: { fullName?: string | null; email?: string | null }) {
  const [state, action, pending] = useActionState(customerUpdateProfile, {});
  return <form action={action} className="sf-profile-form">
    <label>Name<input name="fullName" autoComplete="name" required minLength={2} maxLength={80}
      defaultValue={state.fullName ?? fullName ?? ""} /></label>
    <label>Email ID<input name="email" type="email" autoComplete="email" required maxLength={254}
      defaultValue={state.email ?? email ?? ""} /></label>
    <div className="sf-profile-actions">
      <button className="sf-button sf-button--small" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
      {state.saved && <span role="status">Saved.</span>}
    </div>
    {state.error && <p role="alert">{state.error}</p>}
  </form>;
}
