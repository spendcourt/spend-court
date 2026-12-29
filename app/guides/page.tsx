import type { Metadata } from "next";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Guides — Spend Smarter, Buy Less",
  description:
    "Free guides on impulse buying, cooling-off periods, no-buy challenges, travel spending, and deciding whether to buy — from Spend Court.",
  alternates: { canonical: "/guides" },
  openGraph: {
    title: "Spend Court Guides",
    description: "Practical guides to stop impulse buying and decide purchases well.",
    url: `${SITE_URL}/guides`,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Spend Court" }],
  },
};

export default function GuidesIndex() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Spend Court Guides",
    itemListElement: GUIDES.map((g, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: g.title,
      url: `${SITE_URL}/guides/${g.slug}`,
    })),
  };
  return (
    <main className="wrap guide-wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header>
        <div className="vtext">指南</div>
        <div className="enso"><span className="logo">裁</span></div>
        <h1>GUIDES</h1>
        <div className="rule" />
        <p>Buy less. Choose better.</p>
      </header>
      <section className="guide-method card">
        <h2>How we write these</h2>
        <p>
          No fake experts, no sponsored picks, no invented statistics. Each guide states a
          method you can test yourself — a waiting rule, a cost calculation, a written case —
          and explains the reasoning behind it. Spend Court itself is the method in product
          form: file a case, strangers vote ○ APPROVE / × REJECT with reasons, verdict in
          6 hours, ties go to your wallet. Example cases on the site are labelled 例.
        </p>
      </section>
      <nav className="guide-list" aria-label="Guides">
        {GUIDES.map((g) => (
          <a key={g.slug} className="card guide-card" href={`/guides/${g.slug}`}>
            <span className="guide-kanji" aria-hidden="true">{g.kanji}</span>
            <span>
              <strong>{g.title}</strong>
              <span className="small">{g.description}</span>
            </span>
          </a>
        ))}
      </nav>
      <p className="guide-cta">
        Tempted by something right now? <a href="/?tab=ask">File a case</a> and let strangers decide.
      </p>
      <footer className="foot">
        Essential cookies only · Cookieless analytics · <a href="/privacy">Privacy</a> ·{" "}
        <a href="/">Spend Court</a>
      </footer>
    </main>
  );
}
