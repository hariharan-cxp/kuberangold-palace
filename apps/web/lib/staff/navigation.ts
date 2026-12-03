/**
 * The staff workspace sections, grouped as in the sidebar. Each section is shown only to roles holding one of its permissions
 * (an empty list means every staff member). The same list drives the sidebar, the breadcrumbs and Quick find.
 */
export type NavIconName = "overview" | "orders" | "payments" | "returns" | "refunds" | "products" | "categories" | "collections" | "stock" | "receipts"
  | "vendors" | "customers" | "team" | "roles" | "shipping" | "settings" | "report";
export type NavSection = { href: string; label: string; icon: NavIconName; anyOf: string[]; search?: string };
export type NavGroup = { title: string; sections: NavSection[] };

export const navGroups: NavGroup[] = [
  { title: "", sections: [{ href: "/staff", label: "Overview", icon: "overview", anyOf: [] }] },
  { title: "Sales", sections: [
    { href: "/staff/orders", label: "Orders", icon: "orders", anyOf: ["orders.view"], search: "query" },
    { href: "/staff/payments", label: "Payments", icon: "payments", anyOf: ["payments.approve"], search: "query" },
    { href: "/staff/returns", label: "Returns", icon: "returns", anyOf: ["orders.view"], search: "query" },
    { href: "/staff/refunds", label: "Refunds", icon: "refunds", anyOf: ["orders.view"], search: "query" },
    { href: "/staff/sales-report", label: "Sales report", icon: "report", anyOf: ["orders.view"] },
  ] },
  { title: "Catalog", sections: [
    { href: "/staff/products", label: "Products", icon: "products", anyOf: ["catalog.manage"], search: "q" },
    { href: "/staff/categories", label: "Categories", icon: "categories", anyOf: ["catalog.manage"], search: "q" },
    { href: "/staff/collections", label: "Collections", icon: "collections", anyOf: ["catalog.manage"], search: "q" },
  ] },
  { title: "Inventory", sections: [
    { href: "/staff/stock", label: "Stock", icon: "stock", anyOf: ["stock.adjust", "stock.receive", "catalog.manage"], search: "query" },
    { href: "/staff/stock-receipts", label: "Stock receipts", icon: "receipts", anyOf: ["stock.receive", "vendors.manage"], search: "query" },
    { href: "/staff/vendors", label: "Vendors", icon: "vendors", anyOf: ["vendors.manage"], search: "query" },
  ] },
  { title: "People", sections: [
    { href: "/staff/customers", label: "Customers", icon: "customers", anyOf: ["customers.view"], search: "q" },
    { href: "/staff/team", label: "Team", icon: "team", anyOf: ["staff.manage"], search: "q" },
    { href: "/staff/roles", label: "Roles", icon: "roles", anyOf: ["staff.manage"] },
  ] },
  { title: "Store", sections: [
    { href: "/staff/shipping", label: "Shipping", icon: "shipping", anyOf: ["shipping.manage"], search: "query" },
    { href: "/staff/settings", label: "Settings", icon: "settings", anyOf: ["settings.manage"] },
  ] },
];

export const allSections = navGroups.flatMap((group) => group.sections);

/** Words for route segments in the breadcrumbs that aren't section names or record references. */
export const segmentLabels: Record<string, string> = {
  new: "New", edit: "Edit", invoice: "Invoice", adjust: "Adjust", preview: "Preview", password: "Change password", ui: "Components",
  "packing-slip": "Packing slip", "packing-slips": "Packing slips", bulk: "Add many", compare: "Compare roles",
};

/** Create actions offered under Shortcuts in the profile menu, each shown only with the permission its page needs. */
export const shortcutActions: { href: string; label: string; icon: NavIconName; permission: string }[] = [
  { href: "/staff/products/new", label: "Add product", icon: "products", permission: "catalog.manage" },
  { href: "/staff/stock-receipts/new", label: "Record stock receipt", icon: "receipts", permission: "stock.receive" },
  { href: "/staff/collections/new", label: "Add collection", icon: "collections", permission: "catalog.manage" },
  { href: "/staff/vendors/new", label: "Add vendor", icon: "vendors", permission: "vendors.manage" },
  { href: "/staff/shipping/new", label: "Add PIN code", icon: "shipping", permission: "shipping.manage" },
  { href: "/staff/team/new", label: "Add staff member", icon: "team", permission: "staff.manage" },
];
