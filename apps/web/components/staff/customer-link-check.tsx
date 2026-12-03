"use client";

import { RefreshCw } from "lucide-react";
import { useActionState, useEffect } from "react";
import { FormError } from "@/components/workspace/form";
import { toast } from "@/components/workspace/toast";
import { staffCheckCustomerLink } from "@/lib/staff/customer-actions";

/** Looks the customer up in KuberanGold now instead of waiting for the next scheduled check. */
export function CustomerLinkCheck({ reference }: { reference: string }) {
  const [state, action, pending] = useActionState(staffCheckCustomerLink, {});
  useEffect(() => { if (state.saved) toast(state.saved); }, [state]);
  return <form action={action} className="ws-inline-form">
    <FormError error={state.error} />
    <input type="hidden" name="reference" value={reference} />
    <div className="ws-actions"><button className="ws-btn" disabled={pending}><RefreshCw aria-hidden />{pending ? "Checking…" : "Check again now"}</button></div>
  </form>;
}
