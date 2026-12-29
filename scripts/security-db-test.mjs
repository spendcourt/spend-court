#!/usr/bin/env node
// Fake-data A/B security test against a throwaway in-process Postgres
// (PGlite/WASM) with a stubbed Supabase auth schema. Never touches prod.
// Setup (outside the app dependency tree):
//   mkdir /tmp/pgtest && cd /tmp/pgtest && npm init -y
//   npm install @electric-sql/pglite
//   PGLITE_PATH=/tmp/pgtest/node_modules/@electric-sql/pglite/dist/index.js \
//     node scripts/security-db-test.mjs
// 50 assertions: identity forcing,
// A-accesses-B, demo isolation, rate limits, anon read-only, claim RPC gone.
const { PGlite } = await import(
  process.env.PGLITE_PATH ?? "@electric-sql/pglite");
import { readFileSync } from "node:fs";

const db = new PGlite();
const repo = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
};
async function expectFail(name, sql, params) {
  try { await db.query(sql, params); ok(name, false, "(succeeded, wanted failure)"); }
  catch (e) { ok(name, true); }
}
async function expectOk(name, sql, params) {
  try { const r = await db.query(sql, params); ok(name, true); return r; }
  catch (e) { ok(name, false, e.message); return { rows: [] }; }
}

// ---- Supabase stub: auth schema, roles, uid()/jwt() from settings
await db.exec(`
  create schema auth;
  create table auth.users (id uuid primary key, email text,
    is_anonymous boolean default false, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb) $$;
  create role anon nologin; create role authenticated nologin; create role service_role nologin;
  grant usage on schema public, auth to anon, authenticated, service_role;
  grant execute on function auth.uid(), auth.jwt() to anon, authenticated, service_role;
`);

const schema = readFileSync(`${repo}/supabase/schema.sql`, "utf8")
  .replace("create extension if not exists pgcrypto;", "-- pgcrypto stubbed (gen_random_uuid is core)");
try { await db.exec(schema); ok("schema.sql applies", true); } catch(e){ ok("schema.sql applies", false, e.message); }
const seed = readFileSync(`${repo}/supabase/seed.sql`, "utf8");
try { await db.exec(seed); ok("seed.sql applies after hardened schema", true); } catch(e){ ok("seed.sql applies", false, e.message); }
const mig = readFileSync(`${repo}/supabase/migration-2026-12-30-security-hardening.sql`, "utf8");
try { await db.exec(mig); ok("migration re-run is idempotent", true); } catch(e){ ok("migration re-run is idempotent", false, e.message); }

const A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const C = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
await db.query(`insert into auth.users(id,is_anonymous) values ($1,true),($2,true)`, [A, B]);
await db.query(`insert into auth.users(id,email,is_anonymous,raw_user_meta_data)
  values ($1,'c@example.com',false,'{"judge_name":"admin"}')`, [C]);
let r = await db.query(`select judge_name from public.profiles where id=$1`, [C]);
ok("reserved judge_name in metadata falls back", r.rows[0]?.judge_name?.startsWith("Judge "), JSON.stringify(r.rows));
r = await db.query(`select count(*)::int n from public.profiles where id in ($1,$2)`, [A, B]);
ok("guests get no profile", r.rows[0].n === 0);
r = await db.query(`select count(*)::int n from public.cases where is_demo`);
ok("70 demo cases seeded", r.rows[0].n === 70, String(r.rows[0].n));

async function asUser(uid, isAnon = true) {
  await db.exec(`reset role; set role authenticated;
    set request.jwt.claim.sub = '${uid}';
    set request.jwt.claims = '{"sub":"${uid}","is_anonymous":${isAnon}}';`);
}
async function asAnon() {
  await db.exec(`reset role; set role anon;
    set request.jwt.claim.sub = ''; set request.jwt.claims = '{}';`);
}
async function asOperator() {
  await db.exec(`reset role; set request.jwt.claim.sub=''; set request.jwt.claims='{}';`);
}

// A files a case, trying to forge identity/timestamps/demo flag via columns
// the client may send (author_id/user_id) — guard must force them to A.
await asUser(A);
r = await expectOk("A files case (forged author=B is forced to A)",
  `insert into public.cases(item,price,currency,plea,author_id,user_id)
   values ('Fake test item',100,'USD','testing',$1::text,$1::uuid) returning id,author_id,user_id,is_demo,
   extract(epoch from (closes_at-created_at))/3600 as hrs`, [B]);
const caseA = r.rows[0]?.id;
ok("identity forced to A, not demo, closes +6h",
  r.rows[0]?.author_id === A && r.rows[0]?.user_id === A && r.rows[0]?.is_demo === false
  && Math.abs(r.rows[0]?.hrs - 6) < 0.01, JSON.stringify(r.rows[0]));
await expectFail("A cannot set is_demo column (no grant)",
  `insert into public.cases(item,price,currency,plea,is_demo) values ('x item',1,'USD','why',true)`);
await expectFail("A cannot set closes_at column (no grant)",
  `insert into public.cases(item,price,currency,plea,closes_at) values ('x item',1,'USD','why',now()+interval '99 days')`);
await expectFail("negative price rejected",
  `insert into public.cases(item,price,currency,plea) values ('x item',-5,'USD','why')`);
await expectFail("blank plea rejected",
  `insert into public.cases(item,price,currency,plea) values ('x item',5,'USD','  ')`);
await expectFail("A cannot vote on own case",
  `insert into public.votes(case_id,verdict,reason) values ($1,'approve','mine')`, [caseA]);

// B votes, impersonation attempt, duplicate, tampering
await asUser(B);
r = await expectOk("B votes (forged voter=A forced to B)",
  `insert into public.votes(case_id,voter_id,user_id,verdict,reason)
   values ($1,$2::text,$2::uuid,'reject','too much') returning id,voter_id,user_id`, [caseA, A]);
const voteB = r.rows[0]?.id;
ok("vote identity forced to B", r.rows[0]?.voter_id === B && r.rows[0]?.user_id === B);
await expectFail("B second vote same case rejected",
  `insert into public.votes(case_id,verdict,reason) values ($1,'approve','again')`, [caseA]);
r = await db.query(`update public.cases set price=1, closes_at=now()+interval '99 days' where id=$1 returning id`, [caseA])
  .catch((e) => ({ rows: [], err: e.message }));
ok("B cannot update A's case (no grant/policy)", r.rows.length === 0, r.err ?? "");
r = await db.query(`delete from public.cases where id=$1 returning id`, [caseA]);
ok("B cannot delete A's case", r.rows.length === 0);
await expectFail("B cannot vote on demo case",
  `insert into public.votes(case_id,verdict,reason)
   values ('00000000-0000-4000-8000-000000000001','approve','demo vote')`);
await expectFail("B report with fake target rejected",
  `insert into public.reports(target_type,target_id) values ('case', gen_random_uuid())`);
await expectOk("B reports A's case", `insert into public.reports(target_type,target_id) values ('case',$1)`, [caseA]);
await expectFail("B duplicate report rejected",
  `insert into public.reports(target_type,target_id) values ('case',$1)`, [caseA]);
await expectOk("B blocks A", `insert into public.blocks(blocked_id) values ($1)`, [A]);
await expectFail("B cannot block self", `insert into public.blocks(blocked_id) values ($1)`, [B]);
await expectFail("B cannot block demo author", `insert into public.blocks(blocked_id) values ('demo-author-1')`);

// A cannot see B's report/block; cannot delete B's vote/like
await asUser(A);
r = await db.query(`select count(*)::int n from public.reports`);
ok("A sees zero reports (B's hidden)", r.rows[0].n === 0);
r = await db.query(`select count(*)::int n from public.blocks`);
ok("A sees zero blocks (B's hidden)", r.rows[0].n === 0);
r = await db.query(`delete from public.votes where id=$1 returning id`, [voteB]);
ok("A cannot delete B's vote", r.rows.length === 0);
r = await expectOk("A likes B's reason", `insert into public.reason_likes(vote_id) values ($1) returning liker_id`, [voteB]);
ok("like identity forced to A", r.rows[0]?.liker_id === A);
await asUser(B);
await expectFail("B cannot like own reason",
  `insert into public.reason_likes(vote_id) values ($1)`, [voteB]);
r = await db.query(`delete from public.reason_likes where vote_id=$1 returning vote_id`, [voteB]);
ok("B cannot delete A's like", r.rows.length === 0);

// comments: cross-case parent, demo target
await asUser(A);
r = await expectOk("A files second case",
  `insert into public.cases(item,price,currency,plea) values ('Second fake',50,'EUR','testing') returning id`);
const caseA2 = r.rows[0]?.id;
await asUser(B);
r = await expectOk("B comments on case 1",
  `insert into public.comments(case_id,body) values ($1,'hello') returning id`, [caseA]);
const commentB = r.rows[0]?.id;
await expectFail("cross-case parent rejected",
  `insert into public.comments(case_id,parent_id,body) values ($1,$2,'sneaky')`, [caseA2, commentB]);
await expectOk("same-case reply ok",
  `insert into public.comments(case_id,parent_id,body) values ($1,$2,'reply')`, [caseA, commentB]);
await expectFail("comment on demo case rejected",
  `insert into public.comments(case_id,body) values ('00000000-0000-4000-8000-000000000001','hi')`);

// profiles: guest cannot create; permanent cannot impersonate/reserved
await asUser(B, true);
await expectFail("guest cannot create profile",
  `insert into public.profiles(id,judge_name) values ($1,'Judge B')`, [B]);
await asUser(C, false);
await expectFail("permanent cannot set reserved judge name",
  `update public.profiles set judge_name='Spend Court' where id=$1`, [C]);
await expectOk("permanent sets judge name",
  `update public.profiles set judge_name='Judge Cee' where id=$1`, [C]);
r = await db.query(`update public.profiles set judge_name='Hacked' where id=$1 returning id`, [C]);
ok("own profile update works (sanity)", r.rows.length === 1);
await asUser(B, true);
r = await db.query(`update public.profiles set judge_name='Hacked' where id=$1 returning id`, [C]);
ok("B cannot update C's profile", r.rows.length === 0);

// anon role: read-only, activity has no actor ids
await asAnon();
r = await expectOk("anon can read cases", `select count(*)::int n from public.cases`);
ok("anon reads demo+real cases", r.rows[0].n >= 72);
await expectFail("anon cannot insert case",
  `insert into public.cases(item,price,currency,plea) values ('anon item',1,'USD','why')`);
await expectFail("anon cannot read reports", `select * from public.reports limit 1`);
r = await db.query(`select * from public.activity limit 1`);
ok("activity has no actor_id column", !("actor_id" in (r.rows[0] ?? {})));

// claim RPC gone; rate limit on reports (20/h)
await asOperator();
r = await db.query(`select count(*)::int n from pg_proc where proname='claim_anonymous'`);
ok("claim_anonymous dropped", r.rows[0].n === 0);
await asUser(B);
let limited = false;
for (let i = 0; i < 25; i++) {
  try {
    await db.query(`insert into public.cases(item,price,currency,plea) values ($1,10,'USD','spam test')`, [`Spam ${i}`]);
  } catch (e) { if (/rate_limited/.test(e.message)) { limited = true; break; } }
}
ok("case rate limit fires (5/h per uid)", limited);

// owner delete still works
await asUser(A);
r = await db.query(`delete from public.cases where id=$1 returning id`, [caseA2]);
ok("A deletes own case", r.rows.length === 1);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
