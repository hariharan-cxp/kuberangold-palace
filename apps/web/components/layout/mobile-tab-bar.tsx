"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";

// Floating bottom navigation for phones and tablets. Hidden on laptop and wider screens by storefront.css.
export function MobileTabBar() {
  const path = usePathname();
  const current = (match: boolean) => match ? "page" as const : undefined;
  return (
    <nav className="sf-tabbar" aria-label="Quick navigation">
      <Link href="/" aria-current={current(path === "/")}><Icon name="home" /><span>Home</span></Link>
      <Link href="/shop" aria-current={current(path.startsWith("/shop") || path.startsWith("/collections"))}><Icon name="gem" /><span>Discover</span></Link>
      <button type="button" popoverTarget="sf-drawer"><Icon name="grid" /><span>Categories</span></button>
      <Link href="/#stores"><Icon name="pin" /><span>Find Store</span></Link>
      <Link href="/account" aria-current={current(path.startsWith("/account"))}><Icon name="user" /><span>My Account</span></Link>
    </nav>
  );
}
