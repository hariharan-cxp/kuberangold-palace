"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { PAYMENT_LEAVING } from "@/components/checkout/leave-payment-guard";
import { ManualPaymentForm } from "@/components/checkout/manual-payment-form";
import { TestQr } from "@/components/checkout/test-qr";
import { Icon, type IconName } from "@/components/ui/icon";
import { formatPrice } from "@/lib/format/currency";
import { customerPaymentStatus, customerStartPayment, type StartPaymentInput } from "@/lib/order/payment-actions";
import type { Bank, ManualPaymentDetails, WalletOption } from "@/lib/order/payment-types";

type Method = "wallet" | "upi" | "card" | "netbanking" | "manual";
const methods: { id: Method; label: string; hint: string; icon: IconName }[] = [
  { id: "wallet", label: "KuberanGold Wallet", hint: "Pay from your available balance", icon: "wallet" },
  { id: "upi", label: "UPI", hint: "Scan a QR or use your UPI ID", icon: "qr" },
  { id: "card", label: "Card", hint: "Credit and debit cards", icon: "card" },
  { id: "netbanking", label: "Net Banking", hint: "All major banks", icon: "bank" },
  { id: "manual", label: "Manual payment", hint: "Bank transfer, then share the UTR", icon: "transfer" },
];
const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
const newKey = () => crypto.randomUUID();
const digits = (value: string) => value.replace(/\D/g, "");

/**
 * The payment method list and the selected method's panel. Each Pay now uses a fresh idempotency key, kept
 * until the attempt is accepted, so a double click can't start two attempts.
 */
export function PaymentPanel({ orderNumber, amount, banks, testMode, online, manual, wallet, today }: {
  orderNumber: string; amount: string; banks: Bank[]; testMode: boolean; online: boolean; manual: ManualPaymentDetails | null;
  wallet: WalletOption | null; today: string;
}) {
  const router = useRouter();
  // The wallet is first for linked customers; Manual payment is always last; online methods need a gateway.
  const offered = methods.filter((m) => m.id === "wallet" ? Boolean(wallet) : m.id === "manual" ? Boolean(manual) : online);
  // The wallet pays only in full: it can be chosen when it covers the whole order.
  const walletShort = wallet?.available != null && Number(wallet.available) < Number(amount);
  const walletUsable = Boolean(wallet?.eligible) && !walletShort;
  const [method, setMethod] = useState<Method>((walletUsable ? offered[0]?.id : offered.find((m) => m.id !== "wallet")?.id) ?? "upi");
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState(newKey);
  const [pending, start] = useTransition();
  const [qr, setQr] = useState<{ reference: string; payload: string; url: string } | null>(null);
  const [upiMode, setUpiMode] = useState<"qr" | "id">("qr");
  const [upiId, setUpiId] = useState("");
  const [upiVerified, setUpiVerified] = useState(false);
  const [bank, setBank] = useState("");
  const [card, setCard] = useState({ number: "", name: "", month: "", year: "", cvv: "" });
  const years = useMemo(() => { const y = new Date().getFullYear(); return Array.from({ length: 16 }, (_, i) => String(y + i)); }, []);
  const popular = banks.filter((b) => b.popular);
  const others = banks.filter((b) => !b.popular);

  // While a QR is on screen, check every 5 seconds whether the bank has confirmed it.
  useEffect(() => {
    if (!qr) return;
    const timer = setInterval(async () => {
      const status = await customerPaymentStatus(orderNumber, qr.reference);
      if (status && status.status !== "started") { clearInterval(timer); go(`/checkout/pay/${orderNumber}?payment=${qr.reference}`); }
    }, 5000);
    return () => clearInterval(timer);
  }, [qr, orderNumber, router]);

  // Moving on as part of paying (to the gateway or the payment's status) never asks "leave this page?".
  const go = (url: string) => { window.dispatchEvent(new Event(PAYMENT_LEAVING)); router.push(url); };
  const choose = (next: Method) => { setMethod(next); setError(null); setQr(null); };

  const submit = (input: Omit<StartPaymentInput, "orderNumber" | "idempotencyKey">) => {
    setError(null);
    start(async () => {
      const result = await customerStartPayment({ orderNumber, idempotencyKey: key, ...input });
      if ("error" in result) {
        setError(result.error);
        if (result.status === 409) router.refresh();
        return;
      }
      setKey(newKey());
      const { payment, next } = result;
      if (next.type === "redirect" && next.url) go(next.url);
      else if (next.type === "qr" && next.qrPayload && next.url) setQr({ reference: payment.reference, payload: next.qrPayload, url: next.url });
      else go(`/checkout/pay/${orderNumber}?payment=${payment.reference}`);
    });
  };

  const cardError = (() => {
    const n = digits(card.number);
    if (n.length < 12) return "Enter your card number.";
    if (card.name.trim().length < 2) return "Enter the name on the card.";
    if (!card.month || !card.year) return "Choose the expiry month and year.";
    if (!/^\d{3,4}$/.test(card.cvv)) return "Enter the 3 or 4 digit CVV.";
    return null;
  })();
  const upiValid = /^[a-z0-9._-]{2,256}@[a-z]{2,64}$/i.test(upiId.trim());

  const payButton = (onClick: () => void, disabled = false, label = "Pay now") =>
    <div className="sf-pay-action">
      <span><small>Amount to pay</small><strong>{formatPrice(amount)}</strong></span>
      <button type="button" className="sf-button sf-pay-button" onClick={onClick} disabled={pending || disabled}>
        {pending ? "Please wait…" : label}</button>
    </div>;

  return <div className="sf-pay-grid">
    <nav className="sf-pay-methods" aria-label="Payment methods">
      {offered.map((m) => <button key={m.id} type="button" aria-pressed={method === m.id} onClick={() => choose(m.id)}>
        <Icon name={m.icon} size={22} /><span><strong>{m.label}</strong><small>{m.hint}</small></span>
      </button>)}
    </nav>

    <section className="sf-pay-panel" aria-live="polite">
      {testMode && method !== "manual" && method !== "wallet" && <p className="sf-test-note"><Icon name="shield" size={16} />Test payments: no real money moves.</p>}

      {method === "upi" && <>
        <div className="sf-pay-tabs" role="tablist" aria-label="UPI options">
          <button role="tab" type="button" aria-selected={upiMode === "qr"} onClick={() => { setUpiMode("qr"); setError(null); }}>Scan QR &amp; Pay</button>
          <button role="tab" type="button" aria-selected={upiMode === "id"} onClick={() => { setUpiMode("id"); setQr(null); setError(null); }}>Pay using UPI ID</button>
        </div>
        {upiMode === "qr" ? <div className="sf-upi-qr">
          <div className={"sf-qr-frame" + (qr ? "" : " sf-qr-frame--hidden")}>
            <TestQr payload={qr?.payload ?? orderNumber} />
            {!qr && <button type="button" className="sf-button sf-button--small" onClick={() => submit({ method: "upi", upiMode: "qr" })} disabled={pending}>
              {pending ? "Please wait…" : "View QR"}</button>}
          </div>
          <div>
            <h3>Scan with any UPI app</h3>
            <ol className="sf-steps-list"><li>Open your UPI app</li><li>Scan the QR code</li><li>Approve the payment of {formatPrice(amount)}</li></ol>
            {qr && <p className="sf-waiting"><span className="sf-spinner" aria-hidden="true" />Waiting for your payment…</p>}
            {qr && testMode && <a className="sf-text-button" href={qr.url} data-payment-flow>Open the test UPI app</a>}
          </div>
        </div> : <div className="sf-upi-id">
          <label className="sf-field">UPI ID
            <span className="sf-inline-field">
              <input value={upiId} onChange={(e) => { setUpiId(e.target.value); setUpiVerified(false); }} placeholder="name@bank" autoComplete="off" spellCheck={false} />
              <button type="button" className="sf-button sf-button--small sf-button--outline" onClick={() => upiValid ? setUpiVerified(true) : setError("Enter a valid UPI ID, for example name@bank.")}>
                {upiVerified ? <><Icon name="check" size={16} />Verified</> : "Verify"}</button>
            </span>
          </label>
          <p className="sf-muted sf-small">We&apos;ll send a payment request to this UPI ID. Approve it in your UPI app within 10 minutes.</p>
          {payButton(() => submit({ method: "upi", upiMode: "id", upiId: upiId.trim() }), !upiVerified)}
        </div>}
      </>}

      {method === "card" && <div className="sf-card-form">
        <p className="sf-note"><Icon name="lock" size={16} />Please make sure online transactions are enabled on your card.</p>
        <label className="sf-field">Card number
          <input inputMode="numeric" autoComplete="cc-number" value={card.number} maxLength={23} placeholder="1234 5678 9012 3456"
            onChange={(e) => setCard({ ...card, number: digits(e.target.value).slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ") })} />
        </label>
        <label className="sf-field">Name on card
          <input autoComplete="cc-name" value={card.name} maxLength={60} onChange={(e) => setCard({ ...card, name: e.target.value })} />
        </label>
        <div className="sf-card-row">
          <label className="sf-field">Expiry month<select autoComplete="cc-exp-month" value={card.month} onChange={(e) => setCard({ ...card, month: e.target.value })}>
            <option value="">MM</option>{months.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="sf-field">Expiry year<select autoComplete="cc-exp-year" value={card.year} onChange={(e) => setCard({ ...card, year: e.target.value })}>
            <option value="">YYYY</option>{years.map((y) => <option key={y}>{y}</option>)}</select></label>
          <label className="sf-field">CVV<input type="password" inputMode="numeric" autoComplete="cc-csc" maxLength={4} value={card.cvv}
            onChange={(e) => setCard({ ...card, cvv: digits(e.target.value) })} /></label>
        </div>
        {testMode && <p className="sf-muted sf-small">Test cards: 4111 1111 1111 1111 (approved), 4000 0000 0000 0002 (declined). Any future expiry and any CVV.</p>}
        {payButton(() => cardError ? setError(cardError) : submit({ method: "card", card: { number: digits(card.number), name: card.name.trim(),
          expiryMonth: Number(card.month), expiryYear: Number(card.year), cvv: card.cvv } }))}
      </div>}

      {method === "netbanking" && <div className="sf-netbanking">
        <h3>Popular banks</h3>
        <div className="sf-bank-tiles" role="radiogroup" aria-label="Popular banks">
          {popular.map((b) => <label key={b.code} className="sf-bank-tile" aria-checked={bank === b.code}>
            <input type="radio" name="bank" value={b.code} checked={bank === b.code} onChange={() => setBank(b.code)} />
            <span className="sf-bank-initials" aria-hidden="true">{b.name.split(" ").filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join("")}</span>
            {b.name}
          </label>)}
        </div>
        <label className="sf-field">Other banks<select value={others.some((b) => b.code === bank) ? bank : ""} onChange={(e) => setBank(e.target.value)}>
          <option value="">Choose your bank</option>{others.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}</select></label>
        <p className="sf-muted sf-small">You&apos;ll sign in to your bank to approve the payment.</p>
        {payButton(() => bank ? submit({ method: "netbanking", bank }) : setError("Choose your bank."))}
      </div>}

      {method === "wallet" && wallet && <div className="sf-wallet-pay">
        <div className="sf-wallet-balance">
          <Icon name="wallet" size={28} />
          <span><small>Available balance</small><strong>{wallet.available != null ? formatPrice(wallet.available) : "—"}</strong></span>
        </div>
        {!wallet.eligible ? <p className="sf-form-warning">{wallet.reason ?? "Your KuberanGold Wallet can't be used right now."}</p>
          : walletShort ? <p className="sf-form-warning">Your available balance is less than the order total of {formatPrice(amount)}. The wallet pays only in full,
            so choose another method.</p>
          : <p className="sf-muted sf-small">We&apos;ll take {formatPrice(amount)} from your KuberanGold Wallet. Your new available balance will be{" "}
            {formatPrice((Number(wallet.available) - Number(amount)).toFixed(2))}.</p>}
        {payButton(() => submit({ method: "wallet" }), !walletUsable, "Pay from wallet")}
      </div>}

      {method === "manual" && manual && <ManualPaymentForm orderNumber={orderNumber} amount={amount} details={manual} today={today} />}

      {error && <p className="sf-form-error" role="alert">{error}</p>}
    </section>
  </div>;
}
