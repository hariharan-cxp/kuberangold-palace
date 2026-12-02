import Link from "next/link";
import { addressTypeLabels } from "@/lib/account/types";
import { redirect } from "next/navigation";
import { AccountEmpty } from "@/components/account/account-empty";
import { AccountNav } from "@/components/account/account-nav";
import { AddressForm } from "@/components/account/address-form";
import { Icon } from "@/components/ui/icon";
import { customerRemoveAddress } from "@/lib/account/address-actions";
import { fetchAsCustomer, safeNext } from "@/lib/account/customer-api";
import { customerAccount } from "@/lib/account/customer-session-actions";
import type { CustomerAddress } from "@/lib/account/types";
import { fetchPalaceApi } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import type { DeliveryCheck } from "@/lib/shipping/types";

export const metadata = { title: "Saved addresses", robots: { index: false, follow: false } };

export default async function SavedAddressesPage({ searchParams }: {
  searchParams: Promise<{ new?: string; edit?: string; saved?: string; next?: string }>;
}) {
  const [view, account] = await Promise.all([searchParams, customerAccount()]);
  if (!account) redirect("/account/sign-in?next=/account/addresses");
  const [addresses, states] = await Promise.all([
    fetchAsCustomer<CustomerAddress[]>("/customer-api/addresses"),
    fetchPalaceApi<string[]>("/customer-api/addresses/states"),
  ]);
  const delivery = await Promise.all(addresses.map((address) =>
    fetchPalaceApi<DeliveryCheck>("/catalog/delivery/" + address.pin).catch(() => null)));
  const editing = addresses.find((address) => address.id === view.edit);
  const next = view.next ? safeNext(view.next) : undefined;
  const showForm = Boolean(view.new || editing);

  return <main className="sf-main sf-width sf-account">
    <div className="sf-account-layout">
      <AccountNav account={account} current="addresses" />
      <section className="sf-account-main" aria-labelledby="sf-address-title">
        <div className="sf-account-title-row">
          <h1 id="sf-address-title">{showForm ? (editing ? "Edit Address" : "Add Address") : "Saved Addresses"}</h1>
          {!showForm && addresses.length > 0 && addresses.length < 10 &&
            <Link href="?new=1" className="sf-button sf-button--small"><Icon name="plus" size={16} />Add address</Link>}
        </div>
        {view.saved && !showForm && <p className="sf-form-success" role="status"><Icon name="check" size={18} />Address saved.</p>}
        {showForm ? <AddressForm key={editing?.id ?? "new"} address={editing} states={states} next={next} defaultMobile={account.mobile} />
          : addresses.length === 0 ? <AccountEmpty title="No saved addresses yet!" text="Add where you would like your jewellery delivered." href="?new=1" label="Add address" />
          : <ul className="sf-address-list">
            {addresses.map((address, index) => {
              const check = delivery[index];
              return <li key={address.id} className="sf-address-card">
                <p className="sf-address-name"><strong>{address.fullName}</strong><span className="sf-badge sf-badge--type">{addressTypeLabels[address.addressType ?? "home"]}</span>{address.isDefault && <span className="sf-badge">Default</span>}</p>
                <address>
                  {address.line1}<br />{address.line2}{address.landmark ? <>, near {address.landmark}</> : null}<br />
                  {address.city}, {address.state} {address.pin}<br />Mobile {address.mobile}
                </address>
                {check && <p className={check.serviceable ? "sf-pin-result" : "sf-pin-result sf-pin-result--no"}>
                  {check.serviceable ? (Number(check.fee) === 0 ? "Free delivery" : `Delivery fee ${formatPrice(check.fee ?? "0")}`)
                    : "We don't deliver to this PIN code yet."}</p>}
                <div className="sf-address-actions">
                  <Link href={"?edit=" + address.id} className="sf-text-button">Edit</Link>
                  <form action={customerRemoveAddress}>
                    <input type="hidden" name="id" value={address.id} />
                    <button className="sf-text-button sf-text-button--danger">Remove</button>
                  </form>
                </div>
              </li>;
            })}
          </ul>}
      </section>
    </div>
  </main>;
}
