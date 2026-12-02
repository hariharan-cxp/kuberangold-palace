import { redirect } from "next/navigation";
import { AccountEmpty } from "@/components/account/account-empty";
import { AccountNav } from "@/components/account/account-nav";
import { customerAccount } from "@/lib/account/customer-session-actions";

export const metadata = { title: "Orders", robots: { index: false, follow: false } };

export default async function OrdersPage() {
  const account = await customerAccount();
  if (!account) redirect("/account/sign-in?next=/account/orders");
  return <main className="sf-main sf-width sf-account">
    <div className="sf-account-layout">
      <AccountNav account={account} current="orders" />
      <section className="sf-account-main" aria-labelledby="sf-orders-title">
        <h1 id="sf-orders-title">My Orders</h1>
        <AccountEmpty title="Your order list is empty!" text="Add items to it now." />
      </section>
    </div>
  </main>;
}
