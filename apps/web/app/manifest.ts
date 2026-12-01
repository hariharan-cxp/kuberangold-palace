import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    "id": "/",
    "name": "Kuberangold Palace",
    "short_name": "Kuberangold",
    "start_url": "/",
    "display": "standalone",
    "theme_color": "#FFFFFF",
    "background_color": "#FFFFFF",
    "icons": [
      {
        "src": "/brand/manifest-icons/any-192.png",
        "sizes": "192x192",
        "type": "image/png",
        "purpose": "any"
      },
      {
        "src": "/brand/manifest-icons/any-512.png",
        "sizes": "512x512",
        "type": "image/png",
        "purpose": "any"
      },
      {
        "src": "/brand/manifest-icons/maskable-192.png",
        "sizes": "192x192",
        "type": "image/png",
        "purpose": "maskable"
      },
      {
        "src": "/brand/manifest-icons/maskable-512.png",
        "sizes": "512x512",
        "type": "image/png",
        "purpose": "maskable"
      }
    ]
  };
}
