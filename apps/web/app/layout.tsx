import type { Metadata, Viewport } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { StorefrontOnly } from "@/components/layout/storefront-only";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import type { ReactNode } from "react";
import "@/styles/base.css";
import "@/styles/workspace.css";
import "@/styles/storefront.css";
import "@/styles/staff.css";

const siteUrl = process.env.PALACE_SITE_URL ?? "http://127.0.0.1:3001";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Kuberangold Palace", template: "%s | Kuberangold Palace" },
  description: "The Kuberangold Palace jewellery storefront.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StorefrontOnly><SiteHeader /></StorefrontOnly>
        {children}
        <StorefrontOnly><SiteFooter /><MobileTabBar /></StorefrontOnly>
      </body>
    </html>
  );
}
