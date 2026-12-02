"use client";

import { useActionState, useState } from "react";
import type { CustomerAddress } from "@/lib/account/types";
import { customerPlaceOrder } from "@/lib/order/order-actions";

/**
 * The billing address step. The form is submitted by the Continue to payment buttons in the summary and the
 * phone's sticky bar, which point at it with form="sf-place-order".
 */
export function PlaceOrderForm({ quoteId, addresses, shippingAddressId }: { quoteId: string; addresses: CustomerAddress[]; shippingAddressId: string }) {
  const [state, action] = useActionState(customerPlaceOrder, {});
  const [same, setSame] = useState(true);
  const [billing, setBilling] = useState(shippingAddressId);
  return <form id="sf-place-order" action={action} className="sf-billing">
    <input type="hidden" name="quoteId" value={quoteId} />
    <label className="sf-check"><input type="checkbox" name="billingSameAsShipping" checked={same} onChange={(e) => setSame(e.target.checked)} />
      Same as shipping address</label>
    {!same && <ul className="sf-checkout-addresses" role="radiogroup" aria-label="Billing address">
      {addresses.map((address) => <li key={address.id}>
        <label className="sf-address-option" aria-current={billing === address.id ? "true" : undefined}>
          <input type="radio" name="billingAddressId" value={address.id} checked={billing === address.id} onChange={() => setBilling(address.id!)} className="sf-visually-hidden" />
          <span className="sf-radio" aria-hidden="true" />
          <span><strong>{address.fullName}</strong><br />{address.line1}, {address.line2}, {address.city}, {address.state} {address.pin}</span>
        </label>
      </li>)}
    </ul>}
    {state.error && <p className="sf-form-error" role="alert">{state.error}</p>}
  </form>;
}
