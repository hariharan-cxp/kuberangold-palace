import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import { customerSignOut } from "@/lib/account/customer-session-actions";
import { maskMobile } from "@/lib/account/mask-mobile";
import type { CustomerAccount } from "@/lib/account/types";

type Section = "orders" | "wishlist" | "addresses" | "wallet" | "settings";

/** My Palace side menu: greeting card, then one row per section with a chevron. */
export function AccountNav({ account, current }: { account: CustomerAccount; current: Section }) {
  const rows: { key: Section | "help"; href: string; label: string; icon: IconName; badge?: string }[] = [
    { key: "orders", href: "/account/orders", label: "My Orders", icon: "orders" },
    { key: "wishlist", href: "/wishlist", label: "My Wishlist", icon: "heart" },
    { key: "addresses", href: "/account/addresses", label: "Saved Addresses", icon: "pin" },
    // The wallet row appears only once wallet payments are switched on for an eligible linked customer.
    ...(account.link.walletPaymentsAvailable
      ? [{ key: "wallet" as const, href: "/account#kuberangold", label: "KuberanGold Wallet", icon: "wallet" as const, badge: "New" }] : []),
    { key: "settings", href: "/account", label: "Account Settings", icon: "settings" },
    { key: "help", href: "/#faq", label: "Help", icon: "help" },
  ];
  return <aside className="sf-account-nav" aria-label="My Palace">
    <div className="sf-account-hello">
      <span className="sf-account-avatar" aria-hidden="true"><Icon name="user" size={30} fill="currentColor" strokeWidth={0} /></span>
      <div><span>Hello</span><strong>{account.name ?? maskMobile(account.mobile)}</strong></div>
    </div>
    <ul>
      {rows.map((row) => <li key={row.key}>
        <Link href={row.href} aria-current={current === row.key ? "page" : undefined}>
          <Icon name={row.icon} size={24} /><span>{row.label}</span>
          {row.badge && <small className="sf-account-new">{row.badge}</small>}
          <Icon name="chevronRight" size={18} className="sf-account-chevron" />
        </Link>
      </li>)}
      <li>
        <form action={customerSignOut}>
          <button><Icon name="logout" size={24} /><span>Logout</span><Icon name="chevronRight" size={18} className="sf-account-chevron" /></button>
        </form>
      </li>
    </ul>
  </aside>;
}
