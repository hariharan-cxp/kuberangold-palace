import Link from "next/link";
import { fetchPageData } from "@/lib/api/palace-api";
import type { StaffProduct } from "@/lib/catalog/types";
import { StaffNav } from "@/components/staff/staff-nav";

export default async function StaffDashboardPage() {
  const products = await fetchPageData<StaffProduct[]>("/catalog/staff/products", true);
  const queues = [
    { title: "Draft products", href: "status=draft", size: products.filter((p) => p.status === "draft").length },
    { title: "Published products", href: "status=published", size: products.filter((p) => p.status === "published").length },
    { title: "Products needing stock", href: "stock=attention", size: products.filter((p) => p.status === "published" && p.variants.some((v) => v.stock === 0)).length },
  ];
  return <main className="palace-commerce page-width">
    <StaffNav />
    <h1>Palace catalog overview</h1>
    <div className="palace-queues">
      {queues.map(({ title, href, size }) => <Link href={"/staff/products?" + href} key={href}><strong>{size}</strong>{title}</Link>)}
    </div>
  </main>;
}
