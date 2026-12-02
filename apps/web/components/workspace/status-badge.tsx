import type { Status, Tone } from "@/lib/staff/status";

/** The one status badge: a coloured dot and words, never colour alone. */
export function StatusBadge({ status, tone, children }: { status?: Status; tone?: Tone; children?: React.ReactNode }) {
  return <span className="ws-badge" data-tone={status?.tone ?? tone ?? "neutral"}>{status?.label ?? children}</span>;
}
