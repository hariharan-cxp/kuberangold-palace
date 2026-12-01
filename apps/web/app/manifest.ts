import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kuberangold Palace",
    short_name: "Palace",
    start_url: "/",
    display: "standalone",
    theme_color: "#512837",
    background_color: "#F8F3E9",
    icons: [
      { src: "/brand/icon-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/icon-maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}