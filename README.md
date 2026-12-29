# ⚖️ Spend Court

Strangers vote on your purchases. File a case → ○ APPROVE / × REJECT with a reason → verdict in 6 hours.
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
- 例 70 seeded example cases (20 travel first) — always labelled `例` in UI, `is_demo=true` in data; never presented as real users
- 👤 **Optional accounts** (Supabase Auth email magic link, no password):
  judge name/profile, **Mine** stores your cases / votes / following / verdicts
  across devices, delete your own cases
- 🙈 Anonymous-first: vote/file with no signup. Every visitor silently
  gets a Supabase **anonymous-auth guest session**; adding an email converts
  the same uid into a permanent account, so guest cases/votes/follows stay
  yours. **No DMs**
- 🛡️ Abuse limits in DB (see Security below): identity forced to
  `auth.uid()`, one vote per case per uid, no self-votes, server-set
  timestamps/`closes_at`, immutable content, rate limits on every write
  table, clients can never insert or interact with `is_demo` rows

Without Supabase env vars the app runs in local demo mode (bundled 例 cases, local-only actions).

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
2. Paste **`supabase/schema.sql`** → Run. (Includes the 2026-12-30 security
   hardening; existing production DBs run only
   `supabase/migration-2026-12-30-security-hardening.sql` — see Security.)
3. Paste **`supabase/seed.sql`** → Run. (70 例 cases incl. 20 travel,
   example votes/comments, all `is_demo=true`.)
4. Optional: Database → Replication → enable Realtime for `cases`, `votes`,
   `comments` (live refresh; app works without it).
5. **Settings → API** → copy the **anon public key**
   (Project URL is `https://fhcaekckodznbiaybfur.supabase.co`).

### 3. Supabase Auth (accounts / My Cases)
1. Authentication → Providers → **Email** → enable (magic link, no password),
   keep **Confirm email** on, and enable **Anonymous sign-ins** (guest
   sessions; without this, visitors can read but not write).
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

## Security

Model (hardened 2026-12-30, after an audit of AI-built-site failure modes:
authorization vs login, A-accesses-B, leaked keys, price manipulation,
privilege escalation, OTP abuse, unsafe uploads):

- **Identity:** Supabase anonymous auth. Guests get a real uid; adding an
  email converts the same uid. The old localStorage bearer id + 
  `claim_anonymous` RPC are gone — that id was publicly readable, so anyone
  could harvest and claim another person's rows. Legacy pre-hardening rows
  (`user_id is null`) stay public/readable but cannot be claimed, edited or
  deleted by clients.
- **Authorization (RLS + triggers + column grants):** inserts only as
  `auth.uid()` (guard triggers overwrite any supplied identity), content is
  immutable (no client UPDATE on cases/votes/comments; only `judge_name` is
  updatable, reserved names like "admin" rejected), deletes strictly own
  rows, reports/blocks readable only by their owner, anon (no-session) role
  is read-only, clients cannot supply `id`/`is_demo`/`created_at`/`closes_at`.
- **Manipulation:** price check `0 < price <= 1,000,000` in DB, `closes_at`
  server-set to +6h, no self-votes/self-likes, one vote per case per uid
  (unique indexes), votes only on open non-例 cases, comment parent must be
  in the same case (composite FK + trigger, depth cap), report/block targets
  must exist and be real, 例 content cannot be voted/commented/liked/
  followed/reported via the API.
- **Rate limits:** per-uid on every write table (5 cases/h, 60 votes/h,
  30 comments/h, 120 likes/h, 60 follows/h, 20 reports/h, 30 blocks/h) plus
  generous global hourly circuit-breakers against script floods.
- **Keys:** only the Supabase anon (publishable) key ships to browsers — it
  is public by design and RLS is the lock. No service-role key, JWT secret
  or personal email anywhere in the repo; `npm run security:check` enforces
  this plus header/例-labelling invariants. Run it before every deploy.
- **Headers:** `public/_headers` ships CSP (self + Supabase https/wss +
  Cloudflare Analytics beacon), frame-ancestors none, nosniff, referrer and
  permissions policies, HSTS.
- **Not applicable by design:** no checkout/discount codes, no admin role
  column to escalate into, no file uploads, no AI chat. Magic-link only (no
  OTP code entry in UI); Supabase Auth rate-limits link sending.
- **Residual risk — Sybil:** a determined attacker can mint fresh guest
  sessions (clear storage) to vote again / dodge per-uid limits. Mitigations
  in place: Supabase anonymous-sign-in IP rate limit, global circuit
  breakers, one-vote-per-uid. Next step if abuse appears: enable CAPTCHA
  (Cloudflare Turnstile, free) in Authentication settings and pass
  `captchaToken` in `signInAnonymously`/`signInWithOtp`/`updateUser`.

### Deploying the hardening to production (order matters)

1. Dashboard → Authentication → Providers: enable **Anonymous sign-ins**;
   Email provider on, **Confirm email** on. Authentication → URL
   Configuration: Site URL + redirect URLs = the exact pages.dev origin
   (plus localhost for dev). Consider shortening magic-link expiry and
   reviewing Auth rate limits.
2. Deploy the new client first (push to `main`). It works against the old
   schema because it sends `author_id`/`user_id` = guest uid explicitly.
   Verify as a guest: file a fake case, vote on someone else's fake case,
   follow, like, comment, report, block; then add an email and confirm the
   same cases are still in Mine after confirming.
3. Preflight (SQL Editor, read-only) — duplicates would block unique indexes:
   ```sql
   select case_id, user_id, count(*) from public.votes
    where user_id is not null group by 1,2 having count(*) > 1;
   select vote_id, user_id, count(*) from public.reason_likes
    where user_id is not null group by 1,2 having count(*) > 1;
   select comment_id, user_id, count(*) from public.comment_likes
    where user_id is not null group by 1,2 having count(*) > 1;
   select case_id, user_id, count(*) from public.case_follows
    where user_id is not null group by 1,2 having count(*) > 1;
   select count(*) from public.comments c join public.comments par
     on par.id = c.parent_id where par.case_id <> c.case_id;
   ```
   Clean any rows returned (keep earliest) before step 4.
4. Run `supabase/migration-2026-12-30-security-hardening.sql` in the SQL
   Editor. It is idempotent and transactional. Old cached clients can still
   read afterwards; their writes fail until refresh.
5. Run the A/B checklist below with fake data only. Never test destructively
   on real user rows.

### Two-account A/B verification checklist (fake data only)

Use two browsers/profiles (A = guest, B = guest), plus direct API calls with
the anon key + each session JWT where noted. All must hold:

- [ ] A files a case; B sees it; A cannot vote on own case (UI + API error).
- [ ] B votes once; second B vote on same case rejected (unique).
- [ ] B inserts a vote with `voter_id`/`user_id` set to A's uid via API →
      row is stored as B (forced) or rejected; never as A.
- [ ] B tries to UPDATE A's case (price/closes_at/plea) and DELETE A's
      case/vote/comment/like/follow/block → 0 rows / permission denied.
- [ ] B reads `reports`/`blocks` → only B's own rows; A's are invisible.
- [ ] No-session request (anon key only) INSERT into any table → denied;
      SELECT cases/votes/comments/profiles/activity → works, no actor ids
      in activity, no emails anywhere.
- [ ] Insert with `is_demo=true`, chosen `id`, backdated `created_at`, or
      `closes_at` far future → denied or overwritten to server values
      (closes_at ≈ created_at + 6h).
- [ ] Vote/comment/like/follow/report targeting a 例 case/vote/comment →
      rejected. Comment with parent from another case → rejected.
      Report with random target uuid → rejected.
- [ ] Negative/zero/huge price, blank item/plea/reason → rejected.
- [ ] Profile: guest cannot create profile; permanent user cannot set
      judge_name "admin"/"Spend Court", cannot update another profile,
      cannot change profile id/created_at.
- [ ] `claim_anonymous` RPC no longer exists (404/PGRST202).
- [ ] A adds email (conversion) → same uid, Mine still shows A's guest
      cases/votes/follows; judge name appears. Sign out → fresh guest;
      sign back in via magic link → account rows return.
- [ ] Rate limit: script >5 cases/h or >20 reports/h as one uid → 
      `rate_limited` error. (Fake data; delete afterwards via dashboard.)
- [ ] Response headers on the live site include CSP/nosniff/frame denial;
      site, Realtime updates, magic link and analytics beacon still work.

## Moderation

- 🚩 Reports land in the `reports` table (owner-only read). Review in
  Supabase → Table Editor → `reports`; delete offending rows there
  (dashboard/service role bypasses RLS and guard triggers). Clients cannot
  edit content; owners can delete only their own rows.
- Remove all 例 content when real cases take over:
  ```sql
  delete from public.cases where is_demo;  -- cascades votes/comments
  ```
- Auth emails: watch the built-in mailer rate limit — if users say magic
  links stop arriving, that's the first thing to check.

## Structure

```
app/page.tsx          UI: Vote / Ask / Feed / Mine tabs, account card, comments, follows, share
app/globals.css       icon-first styling
lib/supabase.ts       client + guest-session bootstrap / conversion helpers
lib/types.ts          types, money/verdict helpers
lib/share-card.ts     Story 9:16 + Threads 4:5 canvas cards
lib/demo-data.ts      70 例 cases (fallback / local demo mode)
public/_headers       Cloudflare Pages security headers (CSP etc.)
scripts/security-check.mjs  static security regression checks
supabase/schema.sql   tables, profiles, RLS, guards, rate limits, activity view
supabase/migration-2026-12-30-security-hardening.sql  production hardening
supabase/seed.sql     70 例 cases + example votes/comments
```
