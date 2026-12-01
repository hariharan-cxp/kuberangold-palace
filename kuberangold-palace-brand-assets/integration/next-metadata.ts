import type { Metadata } from 'next';
// Copy web/ to public/brand/. Merge with existing app/layout.tsx metadata.
export const metadata: Metadata = {
  title: 'Kuberangold Palace',
  manifest: '/brand/site.webmanifest',
  icons: {
    icon: [
      { url: '/brand/favicons/favicon.ico', sizes: '16x16 32x32 48x48 64x64 128x128 256x256' },
      { url: '/brand/favicons/favicon-32.png', sizes: '32x32', type: 'image/png' }
    ],
    apple: [{ url: '/brand/apple-touch-icon-180.png', sizes: '180x180' }]
  },
  openGraph: { title: 'Kuberangold Palace', images: [{ url: '/brand/social/open-graph-1200x630.png', width: 1200, height: 630, alt: 'Kuberangold Palace' }] },
  twitter: { card: 'summary_large_image', images: ['/brand/social/open-graph-1200x630.png'] }
};
// Set metadataBase to your actual deployment origin; none is invented here.
