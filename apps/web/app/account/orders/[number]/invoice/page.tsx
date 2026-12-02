import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PrintButton } from "@/components/order/print-button";
import { TaxDocument } from "@/components/order/tax-document";
import { Icon } from "@/components/ui/icon";
import { fetchAsCustomer } from "@/lib/account/customer-api";
import { customerAccount } from "@/lib/account/customer-session-actions";
import { PalaceApiError } from "@/lib/api/palace-api";
import type { InvoiceView } from "@/lib/order/types";

export const metadata = { title: "Invoice", robots: { index: false, follow: false } };

/** The order's tax invoice and any credit notes, printable; only the order's owner can open it. */
export default async function OrderInvoicePage({ params }: { params: Promise<{ number: string }> }) {
  const [{ number }, account] = await Promise.all([params, customerAccount()]);
  if (!account) redirect(`/account/sign-in?next=/account/orders/${encodeURIComponent(number)}/invoice`);
  let invoice: InvoiceView;
  try {
    invoice = await fetchAsCustomer<InvoiceView>(`/customer-api/orders/${encodeURIComponent(number)}/invoice`);
  } catch (error) {
    if (error instanceof PalaceApiError && error.status === 404) notFound();
    throw error;
  }
  return <main className="sf-main sf-width palace-tax-page">
    <p className="palace-no-print"><Link href={"/account/orders/" + invoice.snapshot.orderNumber} className="sf-text-button"><Icon name="chevronLeft" size={16} />Order {invoice.snapshot.orderNumber}</Link></p>
    <div className="palace-tax-actions palace-no-print"><h1>Invoice {invoice.number}</h1><PrintButton label="Download PDF" /></div>
    <p className="sf-muted palace-no-print">Choose &ldquo;Save as PDF&rdquo; in the print dialog to keep a copy.</p>
    <TaxDocument kind="invoice" number={invoice.number} issuedAt={invoice.issuedAt} snapshot={invoice.snapshot} />
    {invoice.creditNotes.map((note) => <TaxDocument key={note.number} kind="credit_note" number={note.number} issuedAt={note.issuedAt} snapshot={note.snapshot} />)}
  </main>;
}
