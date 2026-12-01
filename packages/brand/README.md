# Palace brand

The [brand guide](kit/brand-guide.md) and [asset manifest](kit/asset-manifest.csv) describe the original kit supplied for Kuberangold Palace. The complete kit is in `kit/`.

The storefront uses copies of the desktop and mobile lockups and PWA icons under `apps/web/public/brand/`. Next.js serves the SVG favicon, Apple touch icon, and Open Graph image from metadata files in `apps/web/app/`. The browser SVG and fallback ICO use the Palace monogram on a rounded wine background. Set `PALACE_SITE_URL` to the public origin in the web build environment so social previews use the correct absolute URL.