"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { Shipment } from "@/lib/order/types";

const day = (value: string) => new Date(value + "T00:00:00+05:30").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });

/** Carrier, tracking number with Copy, the carrier's tracking link and the expected delivery date. */
export function ShipmentCard({ shipment, delivered }: { shipment: Shipment; delivered: boolean }) {
  const [copied, setCopied] = useState(false);
  return <section className="sf-shipment" aria-labelledby="sf-shipment-title">
    <span className="sf-shipment-mark"><Icon name="truck" size={24} /></span>
    <div>
      <h2 id="sf-shipment-title">{delivered ? "Delivered by " + shipment.carrier : "Shipped with " + shipment.carrier}</h2>
      <p className="sf-shipment-awb">Tracking number <strong>{shipment.trackingNumber}</strong>
        <button type="button" className="sf-copy" onClick={async () => {
          await navigator.clipboard?.writeText(shipment.trackingNumber).catch(() => undefined);
          setCopied(true); setTimeout(() => setCopied(false), 1500);
        }} aria-label="Copy tracking number">{copied ? "Copied" : "Copy"}</button></p>
      {!delivered && <p>Expected by <strong>{day(shipment.expectedBy)}</strong></p>}
    </div>
    {shipment.trackingUrl && <a className="sf-button sf-button--outline sf-button--small" href={shipment.trackingUrl} target="_blank" rel="noopener noreferrer">
      Track shipment</a>}
  </section>;
}
