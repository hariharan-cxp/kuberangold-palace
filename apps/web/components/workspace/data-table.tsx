import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";
import { SelectAll } from "@/components/workspace/bulk";
import { hrefWith, pageOf, param, sortRows, type ListParams, type Sorter } from "@/lib/staff/list";

export type Column<T> = {
  key: string; header: string; cell: (row: T) => ReactNode;
  /** Makes the column sortable by this value. */
  sort?: Sorter<T>;
  align?: "end";
  /** Hide on tablets and phones (md) or on phones only (sm). */
  hide?: "md" | "sm";
  /** The record's name: links to its view page and becomes the card title on phones. */
  primary?: boolean;
};

/**
 * The one list table. Sorting and pages come from the URL; on phones each row becomes a card with labelled values, and the row
 * actions sit at the bottom of the card. Pass selection to add checkboxes that belong to a BulkBar form.
 */
export function DataTable<T>({ rows, columns, rowKey, params, basePath, actions, muted, current, selection, empty, caption, footer, paginate = true }: {
  rows: T[]; columns: Column<T>[]; rowKey: (row: T) => string; params: ListParams; basePath: string;
  actions?: (row: T) => ReactNode; muted?: (row: T) => boolean; current?: (row: T) => boolean;
  selection?: { form: string; name: string; label: string }; empty?: ReactNode; caption: string; footer?: ReactNode; paginate?: boolean;
}) {
  const sorters = Object.fromEntries(columns.filter((c) => c.sort).map((c) => [c.key, c.sort!]));
  const sorted = sortRows(rows, params, sorters);
  const page = paginate ? pageOf(sorted, params) : { rows: sorted, page: 1, pages: 1, total: sorted.length, from: 1, to: sorted.length };
  const sortKey = param(params, "sort"), desc = param(params, "dir") === "desc";
  if (rows.length === 0 && empty) return <>{empty}</>;
  const hide = (column: Column<T>) => column.hide === "md" ? "ws-hide-md" : column.hide === "sm" ? "ws-hide-sm" : "";
  return <>
    <div className="ws-table-scroll">
      <table className="ws-table">
        <caption className="ws-visually-hidden">{caption}</caption>
        <thead><tr>
          {selection && <th className="ws-td-check"><SelectAll form={selection.form} label={"Select all " + selection.label + " on this page"} /></th>}
          {columns.map((column) => {
            const active = sortKey === column.key;
            return <th key={column.key} scope="col" data-align={column.align} className={hide(column)} aria-sort={active ? (desc ? "descending" : "ascending") : undefined}>
              {column.sort ? <Link className="ws-sort" href={hrefWith(basePath, params, { sort: column.key, dir: active && !desc ? "desc" : "asc" })}
                aria-sort={active ? (desc ? "descending" : "ascending") : undefined}>
                {column.header}{active ? (desc ? <ArrowDown aria-hidden /> : <ArrowUp aria-hidden />) : <ArrowUpDown aria-hidden />}
              </Link> : column.header}
            </th>;
          })}
          {actions && <th className="ws-td-actions"><span className="ws-visually-hidden">Actions</span></th>}
        </tr></thead>
        <tbody>{page.rows.map((row) => <tr key={rowKey(row)} data-muted={muted?.(row) || undefined} aria-current={current?.(row) ? "true" : undefined}>
          {selection && <td className="ws-td-check"><input type="checkbox" className="ws-check" form={selection.form} name={selection.name} value={rowKey(row)}
            data-row aria-label={"Select " + rowKey(row)} /></td>}
          {columns.map((column) => <td key={column.key} data-label={column.header} data-align={column.align}
            className={[column.primary ? "ws-td-primary" : "", hide(column)].filter(Boolean).join(" ") || undefined}>{column.cell(row)}</td>)}
          {actions && <td className="ws-td-actions">{actions(row)}</td>}
        </tr>)}</tbody>
        {footer}
      </table>
    </div>
    {paginate && page.total > 0 && <Pagination basePath={basePath} params={params} {...page} />}
  </>;
}

export function Pagination({ basePath, params, page, pages, total, from, to }: {
  basePath: string; params: ListParams; page: number; pages: number; total: number; from: number; to: number;
}) {
  return <div className="ws-pagination">
    <span>{from}–{to} of {total}</span>
    {pages > 1 && <nav aria-label="Pages" className="ws-row">
      {page > 1 ? <Link className="ws-btn ws-btn--small" href={hrefWith(basePath, params, { page: String(page - 1) })}>Previous</Link>
        : <span className="ws-btn ws-btn--small" aria-disabled="true">Previous</span>}
      <span>Page {page} of {pages}</span>
      {page < pages ? <Link className="ws-btn ws-btn--small" href={hrefWith(basePath, params, { page: String(page + 1) })}>Next</Link>
        : <span className="ws-btn ws-btn--small" aria-disabled="true">Next</span>}
    </nav>}
  </div>;
}

/** The record name cell: a link to its view page plus a secondary line. */
export function PrimaryCell({ href, title, sub, thumb }: { href?: string; title: ReactNode; sub?: ReactNode; thumb?: ReactNode }) {
  const body = <span className="ws-primary-cell">{href ? <Link href={href}>{title}</Link> : <strong>{title}</strong>}{sub && <small>{sub}</small>}</span>;
  return thumb ? <span className="ws-with-thumb">{thumb}{body}</span> : body;
}
