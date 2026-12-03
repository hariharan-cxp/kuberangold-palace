import { redirect } from "next/navigation";
import { AccountEmpty } from "@/components/account/account-empty";
import { AccountNav } from "@/components/account/account-nav";
import { OrderCard } from "@/components/account/order-card";
import { fetchAsCustomer } from "@/lib/account/customer-api";
import { customerAccount } from "@/lib/account/customer-session-actions";
import type { OrderSummary } from "@/lib/order/types";
import { palaceNow } from "@/lib/api/palace-clock";

export const metadata = { title: "Orders", robots: { index: false, follow: false } };

export default async function OrdersPage() {
  const account = await customerAccount();
  if (!account) redirect("/account/sign-in?next=/account/orders");
  const [orders, now] = await Promise.all([fetchAsCustomer<OrderSummary[]>("/customer-api/orders"), palaceNow()]);
  return <main className="sf-main sf-width sf-account">
    <div className="sf-account-layout">
      <AccountNav account={account} current="orders" />
      <section className="sf-account-main" aria-labelledby="sf-orders-title">
        <h1 id="sf-orders-title">My Orders</h1>
        {orders.length === 0 ? <AccountEmpty title="Your order list is empty!" text="Add items to it now." />
          : <div className="sf-order-cards">{orders.map((order) => <OrderCard key={order.number} order={order} now={now} />)}</div>}
      </section>
    </div>
  </main>;
}
