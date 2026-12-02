import type { Metadata } from "next";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { StorefrontChrome } from "./storefront-chrome";
import type { ReactNode } from "react";
import "./palace.css";
import "./storefront.css";

const siteUrl = process.env.PALACE_SITE_URL ?? "http://127.0.0.1:3001";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Kuberangold Palace", template: "%s | Kuberangold Palace" },
  description: "The Kuberangold Palace jewellery storefront.",
  manifest: "/manifest.webmanifest",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StorefrontChrome><SiteHeader /></StorefrontChrome>
        {children}
        <StorefrontChrome><SiteFooter /></StorefrontChrome>
      </body>
    </html>
  );
}
