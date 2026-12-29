#!/usr/bin/env node
// Static security regression checks for Spend Court. No network, no secrets.
// Run: npm run security:check   (also run before every deploy)
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const root = new URL("..", import.meta.url).pathname;
let failures = 0;
const fail = (msg) => { failures++; console.error("FAIL:", msg); };
const ok = (msg) => console.log("ok:  ", msg);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (["node_modules", ".next", "out", "posts", ".git"].includes(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if ([".ts", ".tsx", ".js", ".mjs", ".sql", ".md", ".txt", ".json"].includes(extname(name)))
      out.push(path);
  }
  return out;
}
const files = walk(root).filter((f) => !f.endsWith("package-lock.json")
  && !f.endsWith("scripts/security-check.mjs"));
const text = new Map(files.map((f) => [f, readFileSync(f, "utf8")]));
const all = [...text.values()].join("\n");
const rel = (f) => f.slice(root.length);

// 1. No privileged secrets anywhere in the repo (anon key is public by design;
//    service-role keys / JWT secrets must never appear).
for (const pat of [/service[_-]?role/i, /SUPABASE_SERVICE/i, /jwt[_-]?secret/i,
                   /sb_secret_/i, /-----BEGIN [A-Z ]*PRIVATE KEY-----/]) {
  const hit = files.find((f) => pat.test(text.get(f)));
  // schema/migration/README may *mention* service role as an operator path
  const benign = hit && /service role|service_role in dashboard|service_role bypass/i.test(text.get(hit))
    && !/eyJ[A-Za-z0-9_-]{20,}/.test(text.get(hit));
  if (hit && !benign) fail(`possible secret pattern ${pat} in ${rel(hit)}`);
}
if (!/eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{20,}/.test(all)) ok("no JWT-shaped secrets committed");
else fail("JWT-shaped string committed — check it is not a service-role key");

// 2. Privacy hard rule: no personal email / AI-tool links in public code or copy.
if (new RegExp("muse" + "\\.ai", "i").test(all)) fail("AI-tool link in repo");
else ok("no AI-tool links");
const emails = all.match(/[A-Za-z0-9._%+-]+@(gmail|proton|outlook|hotmail|yahoo)\.[a-z]+/gi);
if (emails) fail(`personal-looking email in repo: ${emails.join(", ")}`);
else ok("no personal emails in repo");

// 3. The harvest-and-claim hole stays closed.
const page = text.get(join(root, "app/page.tsx")) ?? "";
if (/claim_anonymous/.test(page)) fail("client still calls claim_anonymous");
else ok("client does not call claim_anonymous");
const migration = readFileSync(join(root, "supabase/migration-2026-12-30-security-hardening.sql"), "utf8");
if (!/drop function if exists public\.claim_anonymous/.test(migration))
  fail("migration does not drop claim_anonymous");
else ok("migration drops claim_anonymous");
if (!/signInAnonymously/.test(text.get(join(root, "lib/supabase.ts")) ?? ""))
  fail("guest session bootstrap missing");
else ok("anonymous-auth guest session present");

// 4. Seeded examples are labelled 例 in public copy, never DEMO-as-label.
const publicCopy = ["app/page.tsx", "app/privacy/page.tsx", "app/guides/page.tsx",
  "lib/guides.ts", "public/llms.txt"]
  .map((f) => text.get(join(root, f)) ?? "").join("\n");
if (/labelled DEMO|marked\s+<strong>DEMO/.test(publicCopy)) fail("public copy still says labelled DEMO");
else ok("public copy labels examples 例");

// 5. Security headers shipped with the static export.
const headers = existsSync(join(root, "public/_headers"))
  ? readFileSync(join(root, "public/_headers"), "utf8") : "";
for (const h of ["Content-Security-Policy", "frame-ancestors 'none'",
                 "X-Content-Type-Options: nosniff", "Referrer-Policy",
                 "Permissions-Policy", "Strict-Transport-Security"])
  if (!headers.includes(h)) fail(`public/_headers missing ${h}`);
if (headers) ok("security headers present");

// 6. Migration invariants (guards, RLS, grants, rate limits on all writes).
for (const needle of [
  "guard_insert", "auth.uid()", "closes_at  := now() + interval '6 hours'",
  "security_invoker = true", "drop policy if exists cases_update",
  "revoke all on public.cases", "grant insert (item, price",
  "reason_likes_z_rate", "reports_z_rate", "blocks_z_rate",
  "comments_parent_same_case", "is_anonymous",
]) if (!migration.includes(needle)) fail(`migration missing: ${needle}`);
ok("migration invariants checked");

// 7. Client never sends server-owned columns on insert.
for (const pat of [/insert\(\{[^}]*is_demo/, /insert\(\{[^}]*closes_at/,
                   /insert\(\{[^}]*created_at/])
  if (pat.test(page)) fail(`client insert sends server-owned column: ${pat}`);
ok("client inserts omit server-owned columns");

// 8. .env files stay out of git (except the example).
const gitignore = readFileSync(join(root, ".gitignore"), "utf8");
if (!gitignore.includes(".env.*") || !gitignore.includes("!.env.example"))
  fail(".gitignore does not cover .env.* with example exception");
else ok(".gitignore covers env files");

if (failures) { console.error(`\n${failures} security check(s) failed`); process.exit(1); }
console.log("\nAll security checks passed.");
