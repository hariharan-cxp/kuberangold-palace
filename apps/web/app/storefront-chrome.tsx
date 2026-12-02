"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export function StorefrontChrome({ children }: { children: ReactNode }) {
  const path = usePathname();
  return path === "/staff" || path.startsWith("/staff/") ? null : children;
}
