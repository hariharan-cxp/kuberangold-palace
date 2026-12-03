/**
 * Where a paid order is, from release to delivery: Released → Packed → Dispatched → In transit → Out for delivery →
 * Delivered, with the time each stage was reached. Done stages are in the accent, the current one is ringed, the next ones
 * are grey, and a failed delivery attempt shows in red on the Out for delivery stage until the parcel moves on.
 */
export function FulfilmentProgress({ fulfilment, releasedAt, packedAt, events }: {
  fulfilment?: string | null; releasedAt?: string | null; packedAt?: string | null; events: { status: string; createdAt: string }[];
}) {
  const last = (key: string) => events.filter((e) => e.status === key).at(-1)?.createdAt;
  const stages: { key: string; label: string; at?: string | null }[] = [
    { key: "released", label: "Released", at: releasedAt },
    { key: "packed", label: "Packed", at: packedAt },
    { key: "dispatched", label: "Dispatched", at: last("dispatched") },
    { key: "in_transit", label: "In transit", at: last("in_transit") },
    { key: "out_for_delivery", label: "Out for delivery", at: last("out_for_delivery") },
    { key: "delivered", label: "Delivered", at: last("delivered") },
  ];
  const failed = fulfilment === "delivery_failed";
  // The last stage reached: -1 before release; "packing" means released but not yet packed.
  const reached = !releasedAt ? -1 : failed ? 4 : fulfilment === "packing" || !fulfilment ? 0
    : stages.findIndex((s) => s.key === fulfilment);
  const time = (iso?: string | null) => iso
    ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : null;
  return <ol className="ws-delivery-progress" aria-label="Order progress" style={{ "--stages": stages.length } as React.CSSProperties}>
    {stages.map((stage, i) => {
      const isFailed = failed && i === 4;
      const state = isFailed ? "failed" : i < reached ? "done" : i === reached ? "current" : "next";
      const when = isFailed ? time(last("delivery_failed")) : i <= reached ? time(stage.at) : null;
      return <li key={stage.key} data-state={state} aria-current={state === "current" || isFailed ? "step" : undefined}>
        <span className="ws-delivery-dot" aria-hidden />
        <strong>{isFailed ? "Delivery failed" : stage.label}</strong>
        {when && <small>{when}</small>}
      </li>;
    })}
  </ol>;
}
