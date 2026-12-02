"use client";

import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { checkDelivery, rememberedPin } from "@/lib/shipping/delivery-actions";
import type { DeliveryCheck as DeliveryAnswer } from "@/lib/shipping/types";
import { formatPrice } from "@/lib/format/currency";

export function deliveryMessage(check: DeliveryAnswer) {
  if (!check.serviceable) return `We don't deliver to ${check.pin} yet.`;
  return Number(check.fee) === 0 ? `Delivery available to ${check.pin} · Free delivery`
    : `Delivery available to ${check.pin} · Delivery fee ${formatPrice(check.fee ?? "0")}`;
}

/** Check delivery: the same PIN serviceability answer on product pages and in the bag. */
export function DeliveryCheck({ initialPin, onResult, compact = false }: {
  initialPin?: string | null; onResult?: (check: DeliveryAnswer | null) => void; compact?: boolean;
}) {
  const [pin, setPin] = useState(initialPin ?? "");
  const [answer, setAnswer] = useState<DeliveryAnswer | null>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const run = (value: string) => start(async () => {
    const result = await checkDelivery(value);
    setAnswer(result.check ?? null);
    setError(result.error);
    onResult?.(result.check ?? null);
  });

  useEffect(() => {
    if (initialPin) { run(initialPin); return; }
    rememberedPin().then((saved) => { if (saved) { setPin(saved); run(saved); } }).catch(() => undefined);
    // Runs once on mount with the remembered PIN.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div className={compact ? "sf-delivery sf-delivery--compact" : "sf-delivery"}>
    <p><Icon name="truck" size={18} /><strong>Check delivery</strong></p>
    <form className="sf-pin-form" onSubmit={(event) => {
      event.preventDefault();
      if (!/^[1-9][0-9]{5}$/.test(pin)) { setError("Enter a valid 6-digit PIN code"); setAnswer(null); onResult?.(null); return; }
      run(pin);
    }}>
      <label className="sf-visually-hidden" htmlFor={compact ? "sf-pin-bag" : "sf-pin-product"}>Delivery PIN code</label>
      <input id={compact ? "sf-pin-bag" : "sf-pin-product"} inputMode="numeric" autoComplete="postal-code" maxLength={6}
        placeholder="Delivery PIN code" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))} />
      <button type="submit" disabled={pending}>{pending ? "Checking…" : "Check"}</button>
    </form>
    <p aria-live="polite" className={error || (answer && !answer.serviceable) ? "sf-pin-result sf-pin-result--no" : "sf-pin-result"}>
      {error ?? (answer ? deliveryMessage(answer) : "")}
    </p>
  </div>;
}
