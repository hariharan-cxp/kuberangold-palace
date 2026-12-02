import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountNav } from "@/components/account/account-nav";
import { Icon } from "@/components/ui/icon";
import { ProfileForm } from "@/components/account/profile-form";
import { customerAccount, customerProfile } from "@/lib/account/customer-session-actions";
import { maskMobile } from "@/lib/account/mask-mobile";

export const metadata = { title: "Account Settings", robots: { index: false, follow: false } };

export default async function MyPalacePage() {
  const [account, profile] = await Promise.all([customerAccount(), customerProfile()]);
  if (!account || !profile) redirect("/account/sign-in");
  const { counts, link } = account;
  const next = counts.bag > 0
    ? { text: `You have ${counts.bag} ${counts.bag === 1 ? "item" : "items"} in your bag.`, href: "/bag", label: "View bag" }
    : counts.addresses === 0
      ? { text: "Add a delivery address so checkout is quicker.", href: "/account/addresses?new=1", label: "Add a delivery address" }
      : { text: "Explore new designs from Kuberangold Palace.", href: "/shop", label: "Continue shopping" };

  return <main className="sf-main sf-width sf-account">
    <div className="sf-account-layout">
      <AccountNav account={account} current="settings" />
      <section className="sf-account-main" aria-labelledby="sf-account-title">
        <h1 id="sf-account-title">Account Settings</h1>
        <div className="sf-account-next">
          <p>{next.text}</p>
          <Link href={next.href} className="sf-button sf-button--small">{next.label}</Link>
        </div>
        {link.status === "linked" && <div className="sf-account-link" id="kuberangold" role="status">
          <Icon name="check" size={22} />
          <div>
            <strong>KuberanGold account · Linked</strong>
            <p>We found your KuberanGold account for this mobile number.</p>
            {link.walletPaymentsAvailable && <p>You can use your available KuberanGold Wallet balance to pay for eligible Palace jewellery.</p>}
          </div>
        </div>}
        <h2 className="sf-account-heading">Profile</h2>
        <dl className="sf-specs sf-account-details">
          <dt>Mobile number</dt><dd>{maskMobile(account.mobile)} <span className="sf-badge"><Icon name="check" size={14} />Verified</span></dd>
        </dl>
        <ProfileForm fullName={profile.fullName} email={profile.email} />
        <h2 className="sf-account-heading">Password</h2>
        <div className="sf-account-password">
          <p>{profile.hasPassword
            ? "Use your password to sign in with your mobile number or email."
            : "You sign in with an OTP. Create a password to sign in faster."}</p>
          <Link href="/account/password" className="sf-button sf-button--small sf-button--outline">
            {profile.hasPassword ? "Change password" : "Create password"}</Link>
        </div>
        <ul className="sf-account-cards">
          <li><Link href="/account/orders"><Icon name="bag" size={28} /><strong>Orders</strong><span>Track orders and download invoices.</span></Link></li>
          <li><Link href="/wishlist"><Icon name="heart" size={28} /><strong>Wishlist ({counts.wishlist})</strong><span>Designs you saved for later.</span></Link></li>
          <li><Link href="/account/addresses"><Icon name="pin" size={28} /><strong>Saved addresses ({counts.addresses})</strong><span>Where we deliver your jewellery.</span></Link></li>
        </ul>
      </section>
    </div>
  </main>;
}
