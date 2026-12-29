import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GUIDES, getGuide } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return {};
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: `/guides/${g.slug}` },
    openGraph: {
      type: "article",
      title: g.title,
      description: g.description,
      url: `${SITE_URL}/guides/${g.slug}`,
      images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Spend Court" }],
    },
    twitter: { card: "summary_large_image", title: g.title, description: g.description, images: ["/og.jpg"] },
  };
}

/** Render [text](/path) inline links; everything else plain text. */
function Para({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return (
    <p>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        const safe = m && /^\/(?!\/)/.test(m[2]); // internal paths only
        return safe ? <a key={i} href={m[2]}>{m[1]}</a>
          : <span key={i}>{m ? m[1] : part}</span>;
      })}
    </p>
  );
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();
  const url = `${SITE_URL}/guides/${g.slug}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: g.title,
      description: g.description,
      url,
      dateModified: g.updated,
      author: { "@type": "Organization", name: "Spend Court", url: SITE_URL },
      publisher: { "@type": "Organization", name: "Spend Court", url: SITE_URL },
      mainEntityOfPage: url,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: g.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Spend Court", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_URL}/guides` },
        { "@type": "ListItem", position: 3, name: g.title, item: url },
      ],
    },
  ];
  return (
    <main className="wrap guide-wrap">
      {jsonLd.map((ld, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      ))}
      <header>
        <div className="vtext">支出裁判</div>
        <div className="enso"><span className="logo">裁</span></div>
        <p className="guide-crumb"><a href="/">Spend Court</a> · <a href="/guides">Guides</a></p>
      </header>
      <article className="guide-article">
        <h1>{g.title}</h1>
        <p className="small">Updated {g.updated} · Spend Court</p>
        <aside className="card guide-takeaways" aria-label="Key takeaways">
          <h2>Key Takeaways</h2>
          <ul>{g.takeaways.map((t) => <li key={t}>{t}</li>)}</ul>
        </aside>
        {g.sections.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {s.paras.map((p, i) => <Para key={i} text={p} />)}
            {s.list && <ul>{s.list.map((li) => <li key={li}>{li}</li>)}</ul>}
          </section>
        ))}
        <section className="guide-faq">
          <h2>Frequently Asked Questions</h2>
          {g.faq.map((f) => (
            <div key={f.q}>
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </section>
        <section className="card guide-cta-box">
          <p><strong>Still deciding?</strong> File it as a case — strangers vote ○ APPROVE / × REJECT with reasons, verdict in 6 hours.</p>
          <a className="guide-cta-btn" href="/?tab=ask">File a case</a>
        </section>
        <nav className="guide-related" aria-label="Related guides">
          <h2>Read next</h2>
          <ul>
            {g.related.map((r) => {
              const rel = getGuide(r);
              return rel ? <li key={r}><a href={`/guides/${rel.slug}`}>{rel.title}</a></li> : null;
            })}
            <li><a href="/guides">All guides</a></li>
          </ul>
        </nav>
      </article>
      <footer className="foot">
        Essential cookies only · Cookieless analytics · <a href="/privacy">Privacy</a> ·{" "}
        <a href="/guides">Guides</a>
      </footer>
    </main>
  );
}
