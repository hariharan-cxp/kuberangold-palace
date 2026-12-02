import { PrintButton } from "@/components/order/print-button";
import { TaxDocument } from "@/components/order/tax-document";
import { PageHeader } from "@/components/workspace/page-header";
import { fetchPageData } from "@/lib/api/palace-api";
import type { InvoiceView } from "@/lib/order/types";
import { requireStaffPage } from "@/lib/staff/staff-access";

export const metadata = { title: "Invoice" };

/** The order's tax invoice and any credit notes, printable. The workspace frame is left out when printing. */
export default async function StaffOrderInvoicePage({ params }: { params: Promise<{ number: string }> }) {
  await requireStaffPage("orders.view");
  const { number } = await params;
  const invoice = await fetchPageData<InvoiceView>(`/staff-api/orders/${encodeURIComponent(number)}/invoice`, true);
  return <div className="palace-tax-page">
    <div className="ws-no-print">
      <PageHeader title={"Invoice " + invoice.number} back={{ href: "/staff/orders/" + invoice.snapshot.orderNumber, label: invoice.snapshot.orderNumber }}
        meta={invoice.creditNotes.length ? `${invoice.creditNotes.length} credit note${invoice.creditNotes.length === 1 ? "" : "s"} below` : undefined}
        actions={<PrintButton label="Print or save as PDF" />} />
    </div>
    <TaxDocument kind="invoice" number={invoice.number} issuedAt={invoice.issuedAt} snapshot={invoice.snapshot} />
    {invoice.creditNotes.map((note) => <TaxDocument key={note.number} kind="credit_note" number={note.number} issuedAt={note.issuedAt} snapshot={note.snapshot} />)}
  </div>;
}
