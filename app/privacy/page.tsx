import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy — Spend Court",
  description: "Essential cookies only, cookieless aggregate analytics, no ads, no selling your data.",
  alternates: { canonical: "/privacy" },
};

const sections: { icon: string; title: string; body: React.ReactNode }[] = [
  {
    icon: "餅",
    title: "Cookies — essential only",
    body: (
      <>
        <p>○ Essential cookies only · Cookieless aggregate counts.</p>
        <p>
          We use strictly necessary storage only: your sign-in session and a
          random anonymous ID in local storage, so the site remembers your
          votes and cases. That is why there is no cookie banner — nothing
          here needs your consent.
        </p>
        <p>
          × No analytics cookies. × No advertising cookies. × No tracking
          pixels. Visitor counts are aggregate and cookieless. We never sell your data.
        </p>
      </>
    ),
  },
  {
    icon: "集",
    title: "What we collect",
    body: (
      <ul>
        <li>Email address — only if you sign in with a magic link</li>
        <li>Judge name — optional, shown publicly</li>
        <li>Cases you file, votes and reasons, comments</li>
        <li>Cases you follow, likes, reports and blocks</li>
        <li>A random anonymous ID if you use the site without an account</li>
      </ul>
    ),
  },
  {
    icon: "的",
    title: "Why — and our lawful basis",
    body: (
      <ul>
        <li>
          Running Spend Court — showing cases, counting votes, saving your
          cases to your account. <em>Lawful basis: contract.</em>
        </li>
        <li>
          Keeping the court safe — moderation, reports, blocks, stopping
          abuse and spam. <em>Lawful basis: legitimate interests.</em>
        </li>
        <li>
          Sending your magic sign-in link.{" "}
          <em>Lawful basis: contract.</em> No marketing email.
        </li>
      </ul>
    ),
  },
  {
    icon: "公",
    title: "What is public",
    body: (
      <p>
        Cases, votes, reasons, comments and judge names are public — that is
        the point of the court. Your email address is never shown. Do not put
        private details in a case or comment. Cases marked{" "}
        <strong>DEMO</strong> are examples we created, not real users.
      </p>
    ),
  },
  {
    icon: "託",
    title: "Who processes your data",
    body: (
      <ul>
        <li>
          Supabase — database and sign-in, hosted in the EU (Ireland
          region)
        </li>
        <li>Cloudflare — website hosting, delivery, and cookieless aggregate visitor counts (no cookies, no cross-site tracking)</li>
      </ul>
    ),
  },
  {
    icon: "期",
    title: "How long we keep it",
    body: (
      <p>
        Your account and content stay until you delete them or ask us to.
        Deleted data is removed from our database; backups held by our
        processors roll off in their normal cycle. Reports may be kept while
        needed to deal with abuse.
      </p>
    ),
  },
  {
    icon: "権",
    title: "Your rights",
    body: (
      <>
        <p>
          Under the GDPR you can ask for access, correction, deletion,
          portability, or object to how we use your data. Message us (see Contact) and we
          will act on it.
        </p>
        <p>
          You can also complain to your local data protection supervisory
          authority.
        </p>
      </>
    ),
  },
  {
    icon: "子",
    title: "Children",
    body: <p>Spend Court is not directed at children.</p>,
  },
  {
    icon: "便",
    title: "Contact",
    body: (
      <p>
        Privacy questions or requests: message{" "}
        <a href="https://www.instagram.com/spendcourt/">@spendcourt</a> on
        Instagram or Threads.
      </p>
    ),
  },
  {
    icon: "変",
    title: "Changes",
    body: (
      <p>
        If this policy changes, the new version appears on this page with a
        new date. Last updated: 25 Dec 2026.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <div className="wrap">
      <header>
        <div className="vtext" aria-hidden="true">プライバシー</div>
        <div className="enso"><div className="logo"><svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.4" y="2.4" width="19.2" height="19.2" rx="4.2" fill="#c7331d" /><text x="12" y="17.4" textAnchor="middle" fontSize="14.5" fill="#faf7f0" fontFamily="Georgia,serif" fontWeight="600">秘</text></svg></div></div>
        <h1>PRIVACY</h1>
        <div className="rule" aria-hidden="true" />
        <p>Essential cookies only · Cookieless analytics · No ads</p>
      </header>

      {sections.map((s) => (
        <section className="card privacy" key={s.title}>
          <div className="item">
            <svg className="hanko-icon" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="2.4" y="2.4" width="19.2" height="19.2" rx="4.2" fill="#c7331d" />
              <text x="12" y="17.4" textAnchor="middle" fontSize="14.5" fill="#faf7f0"
                fontFamily="'Hiragino Mincho ProN','Yu Mincho',Georgia,serif" fontWeight="600">{s.icon}</text>
            </svg>{" "}{s.title}
          </div>
          <div className="privacy-body">{s.body}</div>
        </section>
      ))}

      <p className="privacy-back">
        <Link href="/">← Back to Spend Court</Link>
      </p>
    </div>
  );
}
