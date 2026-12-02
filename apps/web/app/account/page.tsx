import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { customerProfile, customerSignOut } from "@/lib/account/customer-session-actions";

export const metadata = { title: "My Palace", robots: { index: false, follow: false } };

const upcoming = [
  ["bag", "My orders", "Order history and tracking arrive with Palace checkout."],
  ["heart", "Wishlist", "Save designs you love once the wishlist opens."],
  ["pin", "Saved addresses", "Add delivery addresses when checkout opens."],
] as const;

export default async function MyPalacePage() {
  const profile = await customerProfile();
  if (!profile) redirect("/account/sign-in");
  return <main className="sf-main sf-width sf-account">
    <nav className="sf-breadcrumb" aria-label="Breadcrumb">
      <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">My Palace</span>
    </nav>
    <div className="sf-account-layout">
      <aside className="sf-account-nav" aria-label="My Palace">
        <div className="sf-account-hello"><Icon name="user" size={36} /><div><strong>Hello</strong><span>{profile.mobile}</span></div></div>
        <a href="#profile" aria-current="page">My profile</a>
        {upcoming.map(([, title]) => <span key={title} className="sf-account-soon">{title}<small>Soon</small></span>)}
        <form action={customerSignOut}><button className="sf-account-signout">Sign out</button></form>
      </aside>
      <section className="sf-account-main" id="profile" aria-labelledby="sf-account-title">
        <h1 id="sf-account-title">My profile</h1>
        <dl className="sf-specs sf-account-details">
          <dt>Mobile number</dt><dd>{profile.mobile} <span className="sf-badge"><Icon name="check" size={14} />Verified</span></dd>
        </dl>
        <ul className="sf-account-cards">
          {upcoming.map(([icon, title, text]) => <li key={title}><Icon name={icon} size={28} /><strong>{title}</strong><span>{text}</span></li>)}
        </ul>
        <Link href="/shop" className="sf-button">Continue shopping</Link>
      </section>
    </div>
  </main>;
}
