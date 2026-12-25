import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spend Court ⚖️ Strangers vote on your purchases",
  description: "File a spending case. Strangers vote 👍 APPROVE or 👎 REJECT in 6 hours.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
