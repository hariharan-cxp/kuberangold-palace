"use client";

import { useRouter } from "next/navigation";
import { useTransition, type FormEvent, type ReactNode } from "react";

/**
 * The jewellery listing's filter form (shop and collection pages): choosing any option applies it at once (no Apply button). It navigates on the client and keeps
 * the scroll position, so the results update in place, and leaves empty filters out of the address. Without JavaScript the
 * form still submits normally with its Apply button.
 */
export function FilterForm({ id, action, children }: { id: string; action: string; children: ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const apply = (form: HTMLFormElement) => {
    const params = new URLSearchParams();
    new FormData(form).forEach((value, key) => { if (typeof value === "string" && value) params.set(key, value); });
    const query = params.toString();
    start(() => router.push(action + (query ? "?" + query : ""), { scroll: false }));
  };
  return <form action={action} id={id} data-pending={pending || undefined}
    onChange={(event) => apply(event.currentTarget)}
    onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); apply(event.currentTarget); }}>
    {children}
    <noscript><button className="sf-button sf-button--block">Apply filters</button></noscript>
  </form>;
}

/** Sort control outside the form (in the toolbar): changing it applies at once, with the current filters. */
export function SortSelect({ form, value, children }: { form: string; value: string; children: ReactNode }) {
  return <select name="sort" form={form} defaultValue={value}
    onChange={(event) => event.currentTarget.form?.requestSubmit()}>{children}</select>;
}
