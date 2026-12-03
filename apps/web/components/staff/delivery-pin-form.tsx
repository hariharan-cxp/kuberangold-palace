"use client";

import { useActionState } from "react";
import { Choice, Field, FormActions, FormError, RequiredLegend, Row, Section } from "@/components/workspace/form";
import { pinSlug } from "@/lib/shipping/pin-labels";
import type { DeliveryPin } from "@/lib/shipping/types";
import { staffSaveDeliveryPin } from "@/lib/staff/shipping-actions";


/** Add or edit one delivery PIN code. Edits carry the version so a concurrent change is rejected. */
export function DeliveryPinForm({ pin, startPin }: { pin?: DeliveryPin; startPin?: string }) {
  const [state, action, pending] = useActionState(staffSaveDeliveryPin, {});
  const active = pin?.active ?? true;
  return <form action={action} className="ws-form">
    <RequiredLegend />
    <FormError error={state.error} />
    <input type="hidden" name="version" value={pin?.version ?? 0} />
    <Section title="Delivery">
      <Row>
        <Field label="PIN code" required hint={pin ? "The PIN code can't change." : "Six digits, or * for every PIN code not listed."}>
          {pin ? <input name="pin" value={pin.pin} readOnly /> : <input name="pin" required maxLength={6} pattern="\*|[1-9][0-9]{5}" inputMode="numeric" placeholder="600001" defaultValue={startPin} />}</Field>
        <Field label="Delivery fee (₹)" required hint="0 for free delivery."><input name="fee" required inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" defaultValue={pin?.fee ?? ""} /></Field>
      </Row>
      {pin?.pin !== "*" && <Field label="Area" optional hint="A place name staff can search, for example Coimbatore – RS Puram.">
        <input name="area" maxLength={80} defaultValue={pin?.area ?? ""} autoComplete="off" /></Field>}
    </Section>
    <Section as="fieldset" title="Status">
      <div className="ws-choices">
        <Choice type="radio" name="active" value="on" defaultChecked={active} hint="Customers can check out to this PIN code.">Active</Choice>
        <Choice type="radio" name="active" value="off" defaultChecked={!active} hint="Blocks delivery here, even when the * rule exists.">Inactive</Choice>
      </div>
    </Section>
    <Section title="Reason">
      <Field label="Reason for this change" required hint="Kept in the PIN code's history."><input name="reason" required minLength={3} maxLength={250} placeholder="For example: courier rate update" /></Field>
    </Section>
    <FormActions cancelHref={pin ? "/staff/shipping/" + pinSlug(pin.pin) : "/staff/shipping"} submitLabel={pin ? "Save PIN code" : "Add PIN code"} pending={pending} />
  </form>;
}
