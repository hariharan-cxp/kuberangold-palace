import {
  BarChart3, Boxes, ClipboardList, CreditCard, Factory, IndianRupee, LayoutDashboard, LayoutGrid, Package, Settings, ShieldCheck, ShoppingBag, Truck,
  Undo2, UserCog, Users, type LucideIcon, Tags } from "lucide-react";
import type { NavIconName } from "@/lib/staff/navigation";

/** One icon per workspace section (Lucide, ISC licence), used in the sidebar, Quick find and the overview. */
export const navIcons: Record<NavIconName, LucideIcon> = {
  overview: LayoutDashboard, orders: ShoppingBag, payments: CreditCard, returns: Undo2, refunds: IndianRupee, products: Package,
  categories: Tags, collections: LayoutGrid, stock: Boxes, receipts: ClipboardList, vendors: Factory, customers: Users, team: UserCog, roles: ShieldCheck,
  shipping: Truck, settings: Settings, report: BarChart3,
};
