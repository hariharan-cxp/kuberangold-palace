import Link from "next/link";
import { fetchPageData } from "@/lib/api/palace-api";
import type { Category, StaffProduct } from "@/lib/catalog/types";
import { StaffNav } from "@/components/staff/staff-nav";
import { requireStaffPage } from "@/lib/staff/staff-access";

export default async function StaffProductsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireStaffPage("catalog.manage");
  const [search, products, categories] = await Promise.all([
    searchParams, fetchPageData<StaffProduct[]>("/catalog/staff/products", true), fetchPageData<Category[]>("/catalog/categories"),
  ]);
  const query = typeof search.q === "string" ? search.q.trim().toLowerCase() : "";
  const filtered = products.filter((p) =>
    (!query || p.details.name.toLowerCase().includes(query) || p.variants.some((v) => v.sku.toLowerCase().includes(query))) &&
    (!search.category || p.category === search.category) && (!search.status || p.status === search.status) &&
    (!search.stock || (p.status === "published" && p.variants.some((v) => v.stock === 0))));
  return <main className="palace-commerce page-width">
    <StaffNav />
    <div className="palace-title-row"><h1>Products</h1><Link className="palace-button" href="/staff/products/new">Add product</Link></div>
    <form className="palace-filters" action="/staff/products">
      <label>Search name or SKU<input name="q" defaultValue={query} /></label>
      <label>Category<select name="category" defaultValue={search.category ?? ""}><option value="">All categories</option>
        {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
      <label>Status<select name="status" defaultValue={search.status ?? ""}><option value="">All statuses</option>
        {["draft", "published", "archived"].map((status) => <option key={status}>{status}</option>)}</select></label>
      <label>Stock<select name="stock" defaultValue={search.stock ?? ""}><option value="">All stock</option>
        <option value="attention">Needs stock</option></select></label>
      <button>Apply filters</button>
    </form>
    {filtered.length ? <div className="palace-table"><table>
      <thead><tr><th>Product</th><th>Category</th><th>Status</th><th>SKUs</th></tr></thead>
      <tbody>{filtered.map((p) => <tr key={p.slug}>
        <td><Link href={"/staff/products/" + p.slug}>{p.details.name}</Link></td>
        <td>{categories.find((c) => c.slug === p.category)?.name}</td><td>{p.status}</td><td>{p.variants.length}</td>
      </tr>)}</tbody>
    </table></div> : <p>No matching products.</p>}
  </main>;
}
