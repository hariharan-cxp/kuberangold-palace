import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = { robots: { index: false, follow: false } };

export default function StaffLayout({ children }: { children: ReactNode }) {
  return <>
    <header className="palace-staff-header">
      <div className="page-width">
        <Link href="/staff" aria-label="Palace staff overview">
          <Image src="/brand/header-footer/header-full-640w.png" alt="Kuberangold Palace" width={166} height={30} />
        </Link>
        <span>Staff workspace</span>
      </div>
    </header>
    {children}
  </>;
}
