"use client";

import { useActionState, useEffect } from "react";
import { RoleChoices } from "@/components/staff/add-staff-form";
import { TemporaryPasswordField } from "@/components/staff/temporary-password-field";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { Field, FormActions, FormError, Section } from "@/components/workspace/form";
import { toast } from "@/components/workspace/toast";
import { staffChangeMemberRole, staffUpdateMember } from "@/lib/staff/access-actions";
import type { StaffRole } from "@/lib/staff/types";

/** A staff member's name and, when it can change (not your own, and only while active), their role. */
export function ChangeRoleForm({ reference, roles, current, name, canChangeRole, roleNote }: {
  reference: string; roles: StaffRole[]; current: string; name: string; canChangeRole: boolean; roleNote?: string;
}) {
  const [state, action, pending] = useActionState(staffChangeMemberRole, {});
  return <form action={action} className="ws-form">
    <FormError error={state.error} />
    <input type="hidden" name="reference" value={reference} />
    <input type="hidden" name="currentName" value={name} />
    <input type="hidden" name="currentRole" value={current} />
    <Section title="Name" description="As it appears in every history: stock, orders, receipts and changes.">
      <Field label="Full name" required><input name="fullName" required minLength={2} maxLength={80} defaultValue={name} autoComplete="off" /></Field>
    </Section>
    <Section title="Role" description={canChangeRole ? "The change applies at once; they stay signed in." : roleNote}>
      {canChangeRole && <RoleChoices roles={roles} current={current} />}
    </Section>
    <FormActions cancelHref={"/staff/team/" + reference} submitLabel="Save changes" pending={pending} />
  </form>;
}

/** Ends every session without deactivating: for a lost phone or a shared computer left signed in. */
export function SignOutEverywhereForm({ reference, name, sessions }: { reference: string; name: string; sessions: number }) {
  const [state, action, pending] = useActionState(staffUpdateMember, {});
  useEffect(() => { if (state.saved) toast(state.saved); }, [state]);
  return <form action={action} className="ws-inline-form">
    <FormError error={state.error} />
    <input type="hidden" name="reference" value={reference} />
    <input type="hidden" name="intent" value="sign-out" />
    <p className="ws-muted" style={{ margin: 0 }}>{sessions ? `Signed in on ${sessions} device${sessions === 1 ? "" : "s"} now.` : "Not signed in anywhere now."}</p>
    {sessions > 0 && <div className="ws-actions"><ConfirmSubmit variant="secondary" label="Sign out everywhere" pending={pending} title={`Sign ${name} out everywhere?`}
      tone="primary" confirmLabel="Sign out" message="Every device they're signed in on is signed out. Their account stays active and they can sign in again with their password." /></div>}
  </form>;
}

/** Sets a new temporary password; their current sessions end and they choose their own password at next sign-in. */
export function ResetPasswordForm({ reference, name }: { reference: string; name: string }) {
  const [state, action, pending] = useActionState(staffUpdateMember, {});
  useEffect(() => { if (state.saved) toast(state.saved); }, [state]);
  return <form action={action} className="ws-inline-form">
    <FormError error={state.error} />
    <input type="hidden" name="reference" value={reference} />
    <input type="hidden" name="intent" value="password" />
    <TemporaryPasswordField />
    <div className="ws-actions"><ConfirmSubmit variant="secondary" label="Set temporary password" pending={pending} title={`Reset ${name}'s password?`} tone="primary"
      confirmLabel="Set password" message="They're signed out everywhere and must sign in with the temporary password, then choose their own." /></div>
  </form>;
}
