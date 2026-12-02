"use client";

/** Opens the browser's print dialog, where the customer can save the document as a PDF. */
export function PrintButton({ label = "Download" }: { label?: string }) {
  return <button type="button" className="sf-button sf-button--small palace-no-print" onClick={() => window.print()}>{label}</button>;
}
