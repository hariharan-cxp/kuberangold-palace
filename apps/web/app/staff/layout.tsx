import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: { default: "Staff", template: "%s · Palace staff" }, robots: { index: false, follow: false } };

export default function StaffLayout({ children }: { children: ReactNode }) {
  return children;
}
