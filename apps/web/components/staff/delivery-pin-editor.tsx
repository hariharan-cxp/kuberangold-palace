"use client";

import { useActionState } from "react";
import { staffSaveDeliveryPin } from "@/lib/staff/shipping-actions";
import type { DeliveryPin } from "@/lib/shipping/types";

/** Add or edit one delivery PIN code. Edits carry the version so a concurrent change is rejected. */
export function DeliveryPinEditor({ pin }: { pin?: DeliveryPin }) {
  const [state, action, pending] = useActionState(staffSaveDeliveryPin, {});
  return <form action={action} className="palace-editor">
    <input type="hidden" name="version" value={pin?.version ?? 0} />
    <div className="palace-fields">
      <label>PIN code{pin ? <input name="pin" value={pin.pin} readOnly />
        : <input name="pin" required maxLength={6} pattern="\*|[1-9][0-9]{5}" placeholder="600001, or * for all other PIN codes" />}</label>
      <label>Delivery fee (₹)<input name="fee" required inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" defaultValue={pin?.fee ?? ""} /></label>
    </div>
    <label className="palace-inline"><input type="checkbox" name="active" defaultChecked={pin?.active ?? true} />Active (customers can check out to this PIN code)</label>
    <label>Reason<input name="reason" required maxLength={250} placeholder="For example: courier rate update" /></label>
    {state.error && <p role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : pin ? "Save changes" : "Add PIN code"}</button>
  </form>;
}
