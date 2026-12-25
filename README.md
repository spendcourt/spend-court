# ⚖️ Spend Court

Strangers vote on your purchases. File a case → 👍 APPROVE / 👎 REJECT with a reason → verdict in 6 hours.
Icon-first, minimal words, no categories. English market.

**Stack:** Next.js (App Router, TypeScript) + Supabase (Postgres, RLS, Realtime).
**Budget:** $0 — free tiers only, free `*.pages.dev` subdomain (Cloudflare Pages), **no domain purchase** for now.

## Features

- 🗳️ Vote on cases (item, price USD/GBP/EUR, plea, cheaper alternative, urgency 🔥/⏳/🐢)
- ✍️ Vote requires a short reason; ❤️ like helpful reasons
- 💬 Threaded comments/replies on cases, ❤️ likes, 🚩 report, 🚫 block
- 🔔 Follow a case → verdict shows in **Mine**
- 📡 Activity feed: recent votes / comments / cases / verdicts
- 📸 Instagram Story (9:16) + 🧵 Threads (4:5) share cards, ending
  `👍 APPROVE  👎 REJECT  #SPENDCOURT`
- 🤖 70 seeded (20 travel first) **DEMO** cases — always labelled `DEMO` in UI and data (`is_demo`)
- 👤 **Optional accounts** (Supabase Auth email magic link, no password):
  judge name/profile, **Mine** stores your cases / votes / following / verdicts
  across devices, delete your own cases
- 🙈 Anonymous-first: vote/file with no signup (random id in localStorage);
  on first sign-in anonymous cases/votes/follows are **claimed** into the
  account (`claim_anonymous` RPC). **No DMs**
- 🛡️ Abuse limits in DB: one vote per case per voter, length caps,
  rate-limit triggers (5 cases/h, 60 votes/h, 30 comments/h per actor id),
  votes only while case is open, clients can never insert `is_demo` rows,
  RLS: public read, inserts only as yourself/anonymous, update/delete only
  your own account rows

Without Supabase env vars the app runs in **DEMO MODE** (bundled demo cases, local-only actions).

## Go live — Cloudflare Pages (free)

Accounts already exist: GitHub `spendcourt/spend-court` (public),
Supabase project `spend-court` (`https://fhcaekckodznbiaybfur.supabase.co`),
Cloudflare free account. Vercel is **not** used (blocked by SMS verification).
The app is fully client-side and builds as a **static export** (`out/`),
so Cloudflare Pages free hosting is enough. Magic-link auth redirects to
`window.location.origin` and is handled client-side (`detectSessionInUrl`),
which works on static hosting — just set the Supabase redirect URLs (step 3).

### 1. Upload code to GitHub
Unzip `spend-court-source.zip` (or use this folder) and push to
`spendcourt/spend-court`, branch `main`:
```bash
git init && git add . && git commit -m "Spend Court v1"
git branch -M main
git remote add origin https://github.com/spendcourt/spend-court.git
git push -u origin main
```
`.env` files are git-ignored; never commit secrets. (Browser alternative:
GitHub repo → Add file → Upload files → drag the unzipped contents.)

### 2. Supabase database
1. https://supabase.com/dashboard → project `spend-court` → **SQL Editor**.
2. Paste **`supabase/schema.sql`** → Run.
3. Paste **`supabase/seed.sql`** → Run. (70 DEMO cases incl. 20 travel,
   demo votes/comments, all `is_demo=true`.)
4. Optional: Database → Replication → enable Realtime for `cases`, `votes`,
   `comments` (live refresh; app works without it).
5. **Settings → API** → copy the **anon public key**
   (Project URL is `https://fhcaekckodznbiaybfur.supabase.co`).

### 3. Supabase Auth (accounts / My Cases)
1. Authentication → Providers → **Email** → enable (magic link, no password).
2. Authentication → **URL Configuration**:
   - **Site URL:** `https://spend-court.pages.dev`
     (use the exact subdomain Cloudflare assigns in step 4)
   - **Redirect URLs:** add `https://spend-court.pages.dev`,
     `https://*.spend-court.pages.dev` (preview deploys), and
     `http://localhost:3000` for local dev.
   Without this, magic links bounce to the wrong place.
3. Built-in mailer is free but rate-limited (a few auth emails/hour).
   Before promoting widely, add custom SMTP (Authentication → Emails →
   SMTP Settings) with a free provider (Resend/Brevo). No code change.

Free-plan limits: 500 MB DB, 50k MAU, 5 GB egress, 2 active projects.
**Projects pause after ~7 days of inactivity** — daily traffic keeps it awake.

### 4. Cloudflare Pages (hosting, $0)
1. https://dash.cloudflare.com → **Workers & Pages** → Create → **Pages** →
   **Connect to Git** → authorize GitHub → select `spendcourt/spend-court`.
2. Build settings:
   | Setting | Value |
   |---|---|
   | Production branch | `main` |
   | Framework preset | Next.js (Static HTML Export) — or None |
   | Build command | `npm run build` |
   | Build output directory | `out` |
3. Environment variables (Production + Preview):
   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://fhcaekckodznbiaybfur.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key from step 2.5 |
   | `NEXT_PUBLIC_SITE_URL` | `https://spend-court.pages.dev` (exact assigned subdomain) |
4. **Save and Deploy.** You get a free `https://spend-court.pages.dev`-style
   URL (exact subdomain depends on availability). If it differs, update
   `NEXT_PUBLIC_SITE_URL` and Supabase Site/Redirect URLs to match, redeploy.
5. Put that URL in the Instagram/Threads bio. **No domain purchase** —
   add a custom domain in Pages → Custom domains later when it earns it.

Every push to `main` auto-deploys. Cloudflare Pages free plan allows
commercial use, unlike Vercel Hobby.

### 5. Local dev
```bash
cp .env.example .env.local   # fill in anon key (or leave blank = DEMO MODE)
npm install
npm run dev                  # http://localhost:3000
npm run build                # static export -> out/
npm run typecheck
```

## Moderation

- 🚩 Reports land in the `reports` table (no public read). Review in
  Supabase → Table Editor → `reports`; delete offending rows there
  (service role bypasses RLS). Clients cannot edit/delete content.
- Remove all demo content when real cases take over:
  ```sql
  delete from public.cases where is_demo;  -- cascades votes/comments
  ```
- Anonymous ids are bearer tokens in localStorage. Signed-in rows are
  protected by RLS (`user_id = auth.uid()` for update/delete); anonymous rows
  stay immutable. Claiming requires knowing the anonymous id **and** being
  signed in, so keep the claim RPC as-is.
- Auth emails: watch the built-in mailer rate limit (step 1.9) — if users
  say magic links stop arriving, that's the first thing to check.

## Structure

```
app/page.tsx          UI: Vote / Ask / Feed / Mine tabs, account card, comments, follows, share
app/globals.css       icon-first styling
lib/supabase.ts       client (auth session) + anonymous id
lib/types.ts          types, money/verdict helpers
lib/share-card.ts     Story 9:16 + Threads 4:5 canvas cards
lib/demo-data.ts      70 DEMO cases (fallback / demo mode)
supabase/schema.sql   tables, profiles, claim RPC, RLS, rate limits, activity view
supabase/seed.sql     70 DEMO cases + demo votes/comments
```
