import type { Metadata, Viewport } from "next";
import "./globals.css";

import { SITE_URL } from "@/lib/site";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf7f0",
};

export const metadata: Metadata = {
  applicationName: "Spend Court",
  manifest: "/manifest.webmanifest",
  category: "finance",
  referrer: "strict-origin-when-cross-origin",
  formatDetection: { telephone: false, email: false, address: false },
  appleWebApp: { capable: true, title: "Spend Court", statusBarStyle: "default" },
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Spend Court — Strangers Vote on Your Purchases",
    template: "%s | Spend Court",
  },
  description:
    "Before you buy it, let strangers judge it. File a spending case, get ○ APPROVE / × REJECT votes with reasons in 6 hours, and stop impulse buying. Free, no tracking cookies.",
  keywords: [
    "should I buy it",
    "impulse buying",
    "stop impulse buying",
    "no buy challenge",
    "cooling off period",
    "spending decision",
    "purchase approval",
    "strangers vote on purchases",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Spend Court",
    title: "Spend Court — Strangers Vote on Your Purchases",
    description:
      "File a spending case. Strangers vote ○ APPROVE or × REJECT with reasons. Verdict in 6 hours; ties go to your wallet.",
    url: SITE_URL,
    locale: "en_US",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Spend Court — strangers vote on your purchases" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Spend Court — Strangers Vote on Your Purchases",
    description:
      "Before you buy it, let strangers judge it. ○ APPROVE / × REJECT, verdict in 6 hours.",
    images: ["/og.jpg"],
  },
  robots: {
    index: true, follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  icons: {
    icon: [
      { url: "/icon-192.jpg", sizes: "192x192", type: "image/jpeg" },
      { url: "/icon-512.jpg", sizes: "512x512", type: "image/jpeg" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  // Google Search Console: add the verification token here once the
  // property is created (HTML tag method). No analytics/tracking by design.
  verification: { google: "XwExBHzhotXchoII61_JbURSIyjDm68x56sL3pPgh58" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fhcaekckodznbiaybfur.supabase.co" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://static.cloudflareinsights.com" />
      </head>
      <body>{children}<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "c18b659d0ba141cd8173e7af0d5c28ff"}'></script></body>
    </html>
  );
}
