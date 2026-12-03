"use client";

import { Printer } from "lucide-react";

/** Opens packing slips for the orders ticked in the list, in a new tab ready to print. */
export function PrintSlipsButton({ form }: { form: string }) {
  return <button type="button" className="ws-btn ws-btn--small" onClick={() => {
    const numbers = Array.from(document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][form="${form}"][data-row]:checked`)).map((box) => box.value);
    if (numbers.length) window.open("/staff/orders/packing-slips?numbers=" + encodeURIComponent(numbers.join(",")), "_blank");
  }}><Printer aria-hidden />Print packing slips</button>;
}
