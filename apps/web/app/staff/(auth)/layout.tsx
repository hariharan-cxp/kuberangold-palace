import type { ReactNode } from "react";

/** Sign-in and password pages: one centred card on a light background, without the workspace frame. */
export default function StaffAuthLayout({ children }: { children: ReactNode }) {
  return <main className="ws-auth">{children}</main>;
}
