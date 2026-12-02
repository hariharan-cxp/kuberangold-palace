"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Icon } from "@/components/ui/icon";
import { customerSignOut } from "@/lib/account/customer-session-actions";

const links = [
  ["/account/orders", "My Orders"], ["/wishlist", "My Wishlist"], ["/account/addresses", "Saved Addresses"],
  ["/account", "Account Settings"], ["/#faq", "Help"],
] as const;

/** Slide-in account panel from the header Account button: a welcome and account links, or sign-in for guests. */
export function AccountDrawer({ greeting }: { greeting: string | null }) {
  const panel = useRef<HTMLElement>(null);
  const path = usePathname();
  const close = () => panel.current?.hidePopover();
  // Only shopping pages are worth returning to; from the homepage or account pages, sign-in goes to My Orders.
  const next = path === "/" || path.startsWith("/account") ? "" : "?next=" + encodeURIComponent(path);
  return <aside ref={panel} className="sf-panel sf-account-drawer" id="sf-account-panel" popover="auto" aria-labelledby="sf-account-drawer-title">
    <div className="sf-account-drawer-head">
      <button type="button" className="sf-icon-button" popoverTarget="sf-account-panel" popoverTargetAction="hide" aria-label="Close account menu">
        <Icon name="close" />
      </button>
    </div>
    {greeting ? <div className="sf-account-drawer-body">
      <h2 id="sf-account-drawer-title">Welcome to Your Account, {greeting}</h2>
      <ul>
        {links.map(([href, label]) => <li key={href}><Link href={href} onClick={close}>{label}<Icon name="chevronRight" size={16} /></Link></li>)}
        <li><form action={customerSignOut}><button onClick={close}>Logout<Icon name="chevronRight" size={16} /></button></form></li>
      </ul>
    </div> : <div className="sf-account-drawer-body">
      <h2 id="sf-account-drawer-title">Sign in or Create an Account</h2>
      <p>With a Palace account you can check out faster, save designs to your wishlist and keep your delivery addresses.</p>
      <div className="sf-account-drawer-actions">
        <Link href={"/account/sign-in" + next} className="sf-button sf-button--block" onClick={close}>Sign in</Link>
        <Link href={"/account/sign-up" + next} className="sf-button sf-button--outline sf-button--block" onClick={close}>Create account</Link>
      </div>
    </div>}
  </aside>;
}
