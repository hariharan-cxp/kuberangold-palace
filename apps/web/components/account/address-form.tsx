"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { deliveryMessage } from "@/components/shipping/delivery-check";
import { customerSaveAddress } from "@/lib/account/address-actions";
import type { CustomerAddress } from "@/lib/account/types";
import { checkDelivery } from "@/lib/shipping/delivery-actions";

/** Add or edit a delivery address. The PIN code is checked for delivery as soon as it is complete. */
export function AddressForm({ address, states, next, defaultMobile }: {
  address?: CustomerAddress; states: string[]; next?: string; defaultMobile: string;
}) {
  const [state, action, pending] = useActionState(customerSaveAddress, {});
  const values = state.values;
  const field = (key: keyof CustomerAddress, fallback = "") => values?.[key] ?? String(address?.[key] ?? fallback);
  const [pinNote, setPinNote] = useState<{ text: string; ok: boolean }>();
  const [checking, start] = useTransition();

  const checkPin = (pin: string) => {
    if (!/^[1-9][0-9]{5}$/.test(pin)) { setPinNote(undefined); return; }
    start(async () => {
      const result = await checkDelivery(pin, false);
      setPinNote(result.check ? { text: deliveryMessage(result.check), ok: result.check.serviceable } : { text: result.error ?? "", ok: false });
    });
  };

  return <form action={action} className="sf-form" noValidate={false}>
    {address?.id && <input type="hidden" name="id" value={address.id} />}
    {next && <input type="hidden" name="next" value={next} />}
    <div className="sf-form-grid">
      <label>Full name<input name="fullName" autoComplete="name" required maxLength={80} defaultValue={field("fullName")} /></label>
      <label>Mobile number<input name="mobile" type="tel" autoComplete="tel" required maxLength={18}
        defaultValue={field("mobile", defaultMobile.replace(/^\+91/, ""))} /></label>
      <label className="sf-form-wide">House / flat, building<input name="line1" autoComplete="address-line1" required maxLength={120} defaultValue={field("line1")} /></label>
      <label className="sf-form-wide">Street / area<input name="line2" autoComplete="address-line2" required maxLength={120} defaultValue={field("line2")} /></label>
      <label className="sf-form-wide">Landmark <span className="sf-muted">(optional)</span><input name="landmark" maxLength={80} defaultValue={field("landmark")} /></label>
      <label>City / town<input name="city" autoComplete="address-level2" required maxLength={60} defaultValue={field("city")} /></label>
      <label>State<select name="state" autoComplete="address-level1" required defaultValue={field("state")}>
        <option value="" disabled>Choose a state</option>
        {states.map((name) => <option key={name}>{name}</option>)}
      </select></label>
      <label>PIN code<input name="pin" inputMode="numeric" autoComplete="postal-code" required pattern="[1-9][0-9]{5}" maxLength={6}
        defaultValue={field("pin")} onBlur={(event) => checkPin(event.target.value.trim())}
        onChange={(event) => { if (event.target.value.length === 6) checkPin(event.target.value.trim()); }} />
        <span aria-live="polite" className={pinNote && !pinNote.ok ? "sf-pin-result sf-pin-result--no" : "sf-pin-result"}>
          {checking ? "Checking delivery…" : pinNote?.text}
        </span>
      </label>
      <fieldset className="sf-form-wide sf-address-type">
        <legend>Address type</legend>
        {(["home", "work"] as const).map((type) => <label key={type} className="sf-chip-radio">
          <input type="radio" name="addressType" value={type} defaultChecked={(values?.addressType ?? address?.addressType ?? "home") === type} />
          {type === "home" ? "Home" : "Work"}</label>)}
      </fieldset>
      <label className="sf-form-check sf-form-wide"><input type="checkbox" name="isDefault"
        defaultChecked={values ? values.isDefault === "on" : address?.isDefault} disabled={address?.isDefault} />
        {address?.isDefault ? "This is your default address" : "Make this my default address"}</label>
    </div>
    {state.error && <p className="sf-form-error" role="alert">{state.error}</p>}
    <div className="sf-form-actions">
      <button className="sf-button" disabled={pending}>{pending ? "Saving…" : "Save address"}</button>
      <Link href={next ?? "/account/addresses"} className="sf-button sf-button--outline">Cancel</Link>
    </div>
  </form>;
}
