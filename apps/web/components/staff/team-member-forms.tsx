"use client";

import { useActionState, useEffect } from "react";
import { RoleChoices } from "@/components/staff/add-staff-form";
import { TemporaryPasswordField } from "@/components/staff/temporary-password-field";
import { ConfirmSubmit } from "@/components/workspace/dialog";
import { FormActions, FormError } from "@/components/workspace/form";
import { toast } from "@/components/workspace/toast";
import { staffChangeMemberRole, staffUpdateMember } from "@/lib/staff/access-actions";
import type { StaffRole } from "@/lib/staff/types";

export function ChangeRoleForm({ reference, roles, current }: { reference: string; roles: StaffRole[]; current: string }) {
  const [state, action, pending] = useActionState(staffChangeMemberRole, {});
  return <form action={action} className="ws-form">
    <FormError error={state.error} />
    <input type="hidden" name="reference" value={reference} />
    <RoleChoices roles={roles} current={current} />
    <FormActions cancelHref={"/staff/team/" + reference} submitLabel="Save role" pending={pending} note="The change applies at once." />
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
