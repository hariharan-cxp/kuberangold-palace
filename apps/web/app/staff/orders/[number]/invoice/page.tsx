import Link from "next/link";
import { PrintButton } from "@/components/order/print-button";
import { TaxDocument } from "@/components/order/tax-document";
import { StaffNav } from "@/components/staff/staff-nav";
import { fetchPageData } from "@/lib/api/palace-api";
import type { InvoiceView } from "@/lib/order/types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Invoice" };

/** The order's tax invoice and credit notes for staff, printable. */
export default async function StaffOrderInvoicePage({ params }: { params: Promise<{ number: string }> }) {
  await requireStaffPage("orders.view");
  const { number } = await params;
  const invoice = await fetchPageData<InvoiceView>(`/staff-api/orders/${encodeURIComponent(number)}/invoice`, true);
  return <main className="palace-commerce page-width palace-tax-page">
    <StaffNav />
    <p className="palace-no-print"><Link href={"/staff/orders/" + invoice.snapshot.orderNumber}>Order {invoice.snapshot.orderNumber}</Link></p>
    <div className="palace-tax-actions palace-no-print"><h1>Invoice {invoice.number}</h1><PrintButton label="Print" /></div>
    <TaxDocument kind="invoice" number={invoice.number} issuedAt={invoice.issuedAt} snapshot={invoice.snapshot} />
    {invoice.creditNotes.map((note) => <TaxDocument key={note.number} kind="credit_note" number={note.number} issuedAt={note.issuedAt} snapshot={note.snapshot} />)}
  </main>;
}
