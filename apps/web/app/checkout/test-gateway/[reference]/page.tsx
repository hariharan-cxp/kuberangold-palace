import { notFound, redirect } from "next/navigation";
import { fetchAsCustomer } from "@/lib/account/customer-api";
import { customerAccount } from "@/lib/account/customer-session-actions";
import { PalaceApiError } from "@/lib/api/palace-api";
import { formatPrice } from "@/lib/format/currency";
import { customerTestGatewayDecision } from "@/lib/order/test-gateway-actions";
import type { Payment } from "@/lib/order/payment-types";

export const metadata = { title: "Test payment gateway", robots: { index: false, follow: false } };

const methodLabel = { upi: "UPI", card: "Card", netbanking: "Net Banking", wallet: "Wallet", manual: "Manual" } as const;

/**
 * Stands in for a payment gateway's hosted page (card 3-D Secure, bank sign-in, UPI app) in local development.
 * Approve or Decline sends the same signed callback a real gateway would.
 */
export default async function TestGatewayPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  if (!(await customerAccount())) redirect("/account/sign-in");
  let payment: Payment;
  try {
    payment = await fetchAsCustomer<Payment>("/payments-api/test-gateway/payments/" + encodeURIComponent(reference));
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 404) notFound();
    throw error;
  }
  const finished = payment.status === "succeeded" || payment.status === "failed";
  return <main className="sf-test-gateway">
    <div className="sf-test-gateway-card">
      <p className="sf-test-gateway-flag">Test gateway · no real money moves</p>
      <h1>{payment.method === "netbanking" ? payment.instrument : payment.method === "upi" ? "UPI payment request" : "Confirm your card payment"}</h1>
      <dl>
        <dt>Merchant</dt><dd>Kuberangold Palace</dd>
        <dt>Amount</dt><dd><strong>{formatPrice(payment.amount)}</strong></dd>
        <dt>Method</dt><dd>{methodLabel[payment.method]} · {payment.instrument}</dd>
        <dt>Order</dt><dd>{payment.orderNumber}</dd>
        <dt>Payment</dt><dd>{payment.reference}</dd>
      </dl>
      {finished ? <p>This payment is already {payment.status === "succeeded" ? "approved" : "declined"}.</p> : null}
      <form action={customerTestGatewayDecision} className="sf-test-gateway-actions">
        <input type="hidden" name="reference" value={payment.reference} />
        <input type="hidden" name="orderNumber" value={payment.orderNumber} />
        {!finished && <button name="outcome" value="success" className="sf-button">Approve payment</button>}
        {!finished && <button name="outcome" value="failure" className="sf-button sf-button--outline">Decline</button>}
        {finished && <button name="outcome" value="none" className="sf-button">Back to Palace</button>}
      </form>
    </div>
  </main>;
}
