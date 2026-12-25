import type { Metadata } from "next";
import "./globals.css";

import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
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
    images: [{ url: "/og.jpg", width: 1080, height: 1080, alt: "Spend Court" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Spend Court — Strangers Vote on Your Purchases",
    description:
      "Before you buy it, let strangers judge it. ○ APPROVE / × REJECT, verdict in 6 hours.",
    images: ["/og.jpg"],
  },
  robots: { index: true, follow: true },
  icons: { icon: "/icon.jpg", apple: "/icon.jpg" },
  // Google Search Console: add the verification token here once the
  // property is created (HTML tag method). No analytics/tracking by design.
  // verification: { google: "PASTE_GSC_TOKEN_HERE" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "c18b659d0ba141cd8173e7af0d5c28ff"}'></script></body>
    </html>
  );
}
