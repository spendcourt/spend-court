-- Spend Court — Supabase schema
-- Anonymous-first + optional accounts: every visitor gets a random anonymous id
-- (localStorage UUID) and can vote/file with no signup. Supabase Auth (email
-- magic link) accounts store cases/votes/follows across devices; anonymous
-- rows are claimed into the account on first sign-in (claim_anonymous RPC).
-- No DMs. RLS + check constraints + unique keys + rate-limit triggers
-- are the abuse controls. Run this in Supabase SQL Editor, then run seed.sql.

create extension if not exists pgcrypto;

-- ============ TABLES ============

create table if not exists public.cases (
  id          uuid primary key default gen_random_uuid(),
  item        text not null check (char_length(item) between 2 and 80),
  price       numeric(12,2) not null check (price > 0 and price <= 1000000),
  currency    text not null check (currency in ('USD','GBP','EUR')),
  plea        text not null check (char_length(plea) between 2 and 240),
  alternative text check (alternative is null or char_length(alternative) <= 160),
  urgency     text not null default 'soon' check (urgency in ('now','soon','later')),
  author_id   text not null check (char_length(author_id) between 8 and 64),
  is_demo     boolean not null default false,
  created_at  timestamptz not null default now(),
  closes_at   timestamptz not null default (now() + interval '6 hours')
);
create index if not exists cases_created_idx on public.cases (created_at desc);
create index if not exists cases_author_idx  on public.cases (author_id, created_at desc);

create table if not exists public.votes (
  id         uuid primary key default gen_random_uuid(),
  case_id    uuid not null references public.cases(id) on delete cascade,
  voter_id   text not null check (char_length(voter_id) between 8 and 64),
  verdict    text not null check (verdict in ('approve','reject')),
  reason     text not null check (char_length(reason) between 2 and 240),
  is_demo    boolean not null default false,
  created_at timestamptz not null default now(),
  unique (case_id, voter_id)          -- one vote per case per anonymous voter
);
create index if not exists votes_case_idx  on public.votes (case_id, created_at desc);
create index if not exists votes_voter_idx on public.votes (voter_id, created_at desc);

-- Threaded comments / replies (reply to a case, or to a comment via parent_id)
create table if not exists public.comments (
  id         uuid primary key default gen_random_uuid(),
  case_id    uuid not null references public.cases(id) on delete cascade,
  parent_id  uuid references public.comments(id) on delete cascade,
  author_id  text not null check (char_length(author_id) between 8 and 64),
  body       text not null check (char_length(body) between 1 and 500),
  is_demo    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists comments_case_idx   on public.comments (case_id, created_at);
create index if not exists comments_parent_idx on public.comments (parent_id);
create index if not exists comments_author_idx on public.comments (author_id, created_at desc);

-- Liking a helpful vote reason
create table if not exists public.reason_likes (
  vote_id    uuid not null references public.votes(id) on delete cascade,
  liker_id   text not null check (char_length(liker_id) between 8 and 64),
  created_at timestamptz not null default now(),
  primary key (vote_id, liker_id)
);

-- Liking a comment
create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments(id) on delete cascade,
  liker_id   text not null check (char_length(liker_id) between 8 and 64),
  created_at timestamptz not null default now(),
  primary key (comment_id, liker_id)
);

-- Following a case to see its verdict
create table if not exists public.case_follows (
  case_id     uuid not null references public.cases(id) on delete cascade,
  follower_id text not null check (char_length(follower_id) between 8 and 64),
  created_at  timestamptz not null default now(),
  primary key (case_id, follower_id)
);
create index if not exists follows_follower_idx on public.case_follows (follower_id, created_at desc);

-- Report basics (moderation queue; read via service role / dashboard only)
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id text not null check (char_length(reporter_id) between 8 and 64),
  target_type text not null check (target_type in ('case','vote','comment')),
  target_id   uuid not null,
  reason      text check (reason is null or char_length(reason) <= 240),
  created_at  timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

-- Block basics: blocker no longer sees blocked author's content (enforced in app queries)
create table if not exists public.blocks (
  blocker_id text not null check (char_length(blocker_id) between 8 and 64),
  blocked_id text not null check (char_length(blocked_id) between 8 and 64),
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- ============ ACTIVITY FEED VIEW ============
create or replace view public.activity as
  select 'vote'::text as kind, v.case_id, v.voter_id as actor_id,
         v.verdict as detail, v.is_demo, v.created_at
    from public.votes v
  union all
  select 'comment', c.case_id, c.author_id, left(c.body, 80), c.is_demo, c.created_at
    from public.comments c
  union all
  select 'case', c.id, c.author_id, c.item, c.is_demo, c.created_at
    from public.cases c
  union all
  select 'verdict', c.id, c.author_id,
         case when coalesce(a.approve,0) > coalesce(a.reject,0)
              then 'approved' else 'rejected' end,
         c.is_demo, c.closes_at
    from public.cases c
    left join (
      select case_id,
             count(*) filter (where verdict='approve') as approve,
             count(*) filter (where verdict='reject')  as reject
        from public.votes group by case_id
    ) a on a.case_id = c.id
   where c.closes_at <= now();

-- ============ RATE LIMITS (trigger-based, per anonymous id) ============
create or replace function public.rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  actor text; lim int; win interval; n int;
begin
  if tg_table_name = 'cases' then
    actor := new.author_id; lim := 5;  win := interval '1 hour';
    select count(*) into n from public.cases
     where author_id = actor and created_at > now() - win;
  elsif tg_table_name = 'votes' then
    actor := new.voter_id; lim := 60; win := interval '1 hour';
    select count(*) into n from public.votes
     where voter_id = actor and created_at > now() - win;
  elsif tg_table_name = 'comments' then
    actor := new.author_id; lim := 30; win := interval '1 hour';
    select count(*) into n from public.comments
     where author_id = actor and created_at > now() - win;
  else
    return new;
  end if;
  if n >= lim then
    raise exception 'rate_limited: slow down' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists cases_rate on public.cases;
create trigger cases_rate before insert on public.cases
  for each row when (new.is_demo = false) execute function public.rate_limit();
drop trigger if exists votes_rate on public.votes;
create trigger votes_rate before insert on public.votes
  for each row when (new.is_demo = false) execute function public.rate_limit();
drop trigger if exists comments_rate on public.comments;
create trigger comments_rate before insert on public.comments
  for each row when (new.is_demo = false) execute function public.rate_limit();

-- Votes/comments only while the case is open (demo cases exempt so seed always loads)
create or replace function public.case_must_be_open() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.is_demo then return new; end if;
  if exists (select 1 from public.cases c
              where c.id = new.case_id and c.closes_at <= now()) then
    raise exception 'case_closed' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists votes_open on public.votes;
create trigger votes_open before insert on public.votes
  for each row execute function public.case_must_be_open();

-- ============ ROW LEVEL SECURITY ============
alter table public.cases         enable row level security;
alter table public.votes         enable row level security;
alter table public.comments      enable row level security;
alter table public.reason_likes  enable row level security;
alter table public.comment_likes enable row level security;
alter table public.case_follows  enable row level security;
alter table public.reports       enable row level security;
alter table public.blocks        enable row level security;

-- Public read for content tables
drop policy if exists cases_read on public.cases;
create policy cases_read on public.cases for select using (true);
drop policy if exists votes_read on public.votes;
create policy votes_read on public.votes for select using (true);
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select using (true);
drop policy if exists reason_likes_read on public.reason_likes;
create policy reason_likes_read on public.reason_likes for select using (true);
drop policy if exists comment_likes_read on public.comment_likes;
create policy comment_likes_read on public.comment_likes for select using (true);
drop policy if exists follows_read on public.case_follows;
create policy follows_read on public.case_follows for select using (true);

-- Anonymous insert, but never as demo content (is_demo must be false from clients)
drop policy if exists cases_insert on public.cases;
create policy cases_insert on public.cases for insert with check (is_demo = false);
drop policy if exists votes_insert on public.votes;
create policy votes_insert on public.votes for insert with check (is_demo = false);
drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert with check (is_demo = false);
drop policy if exists reason_likes_insert on public.reason_likes;
create policy reason_likes_insert on public.reason_likes for insert with check (true);
drop policy if exists comment_likes_insert on public.comment_likes;
create policy comment_likes_insert on public.comment_likes for insert with check (true);
drop policy if exists follows_insert on public.case_follows;
create policy follows_insert on public.case_follows for insert with check (true);
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert with check (true);
drop policy if exists blocks_insert on public.blocks;
create policy blocks_insert on public.blocks for insert with check (true);

-- Undo own like / follow / block (client filters by its anonymous id;
-- note: anonymous ids are bearer tokens in localStorage, acceptable for v1)
drop policy if exists reason_likes_delete on public.reason_likes;
create policy reason_likes_delete on public.reason_likes for delete using (true);
drop policy if exists comment_likes_delete on public.comment_likes;
create policy comment_likes_delete on public.comment_likes for delete using (true);
drop policy if exists follows_delete on public.case_follows;
create policy follows_delete on public.case_follows for delete using (true);
drop policy if exists blocks_delete on public.blocks;
create policy blocks_delete on public.blocks for delete using (true);

-- No update/delete policies for cases/votes/comments/reports:
-- content is immutable from clients; moderation via service role in dashboard.
-- Reports and blocks have no public read policy (private by default).

-- ============ ACCOUNTS (Supabase Auth, email magic link) ============
-- Optional accounts: signed-in rows carry user_id; anonymous rows keep
-- user_id = null and their localStorage actor id. Public read stays;
-- only the owner (user_id = auth.uid()) can update/delete account rows.

create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  judge_name  text not null default 'Judge'
              check (char_length(trim(judge_name)) between 2 and 24),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.cases         add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.votes         add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.comments      add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.reason_likes  add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.comment_likes add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.case_follows  add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.reports       add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.blocks        add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists cases_user_idx    on public.cases (user_id, created_at desc);
create index if not exists votes_user_idx    on public.votes (user_id, created_at desc);
create index if not exists comments_user_idx on public.comments (user_id, created_at desc);
create index if not exists follows_user_idx  on public.case_follows (user_id, created_at desc);

-- Auto-create a profile (judge name) when an auth user is created.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, judge_name)
  values (new.id,
          coalesce(nullif(trim(new.raw_user_meta_data->>'judge_name'), ''),
                   'Judge ' || upper(substr(new.id::text, 1, 4))))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Claim anonymous rows into the signed-in account. The anonymous id is a
-- bearer token from localStorage, so claiming requires knowing it AND being
-- signed in. Duplicate votes/likes/follows (same case already done as the
-- account) are dropped so one person still gets one vote.
create or replace function public.claim_anonymous(p_anon_id text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  n_cases int := 0; n_votes int := 0; n_comments int := 0; n_follows int := 0;
begin
  if uid is null then raise exception 'not_signed_in' using errcode = 'P0001'; end if;
  if p_anon_id is null or char_length(p_anon_id) < 8 then
    return jsonb_build_object('cases',0,'votes',0,'comments',0,'follows',0);
  end if;

  update public.cases set user_id = uid
   where author_id = p_anon_id and user_id is null and is_demo = false;
  get diagnostics n_cases = row_count;

  delete from public.votes v
   where v.voter_id = p_anon_id and v.user_id is null
     and exists (select 1 from public.votes x
                  where x.case_id = v.case_id and x.user_id = uid);
  update public.votes set user_id = uid
   where voter_id = p_anon_id and user_id is null and is_demo = false;
  get diagnostics n_votes = row_count;

  update public.comments set user_id = uid
   where author_id = p_anon_id and user_id is null and is_demo = false;
  get diagnostics n_comments = row_count;

  delete from public.case_follows f
   where f.follower_id = p_anon_id and f.user_id is null
     and exists (select 1 from public.case_follows x
                  where x.case_id = f.case_id and x.user_id = uid);
  update public.case_follows set user_id = uid
   where follower_id = p_anon_id and user_id is null;
  get diagnostics n_follows = row_count;

  delete from public.reason_likes l
   where l.liker_id = p_anon_id and l.user_id is null
     and exists (select 1 from public.reason_likes x
                  where x.vote_id = l.vote_id and x.user_id = uid);
  update public.reason_likes set user_id = uid
   where liker_id = p_anon_id and user_id is null;

  delete from public.comment_likes l
   where l.liker_id = p_anon_id and l.user_id is null
     and exists (select 1 from public.comment_likes x
                  where x.comment_id = l.comment_id and x.user_id = uid);
  update public.comment_likes set user_id = uid
   where liker_id = p_anon_id and user_id is null;

  update public.reports set user_id = uid
   where reporter_id = p_anon_id and user_id is null;
  update public.blocks set user_id = uid
   where blocker_id = p_anon_id and user_id is null;

  return jsonb_build_object('cases', n_cases, 'votes', n_votes,
                            'comments', n_comments, 'follows', n_follows);
end $$;
revoke all on function public.claim_anonymous(text) from public, anon;
grant execute on function public.claim_anonymous(text) to authenticated;

-- ============ ACCOUNT RLS ============
alter table public.profiles enable row level security;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert
  with check (id = auth.uid());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- Inserts: anonymous (user_id null) or as yourself; never as someone else,
-- never as demo content.
drop policy if exists cases_insert on public.cases;
create policy cases_insert on public.cases for insert
  with check (is_demo = false and (user_id is null or user_id = auth.uid()));
drop policy if exists votes_insert on public.votes;
create policy votes_insert on public.votes for insert
  with check (is_demo = false and (user_id is null or user_id = auth.uid()));
drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert
  with check (is_demo = false and (user_id is null or user_id = auth.uid()));
drop policy if exists reason_likes_insert on public.reason_likes;
create policy reason_likes_insert on public.reason_likes for insert
  with check (user_id is null or user_id = auth.uid());
drop policy if exists comment_likes_insert on public.comment_likes;
create policy comment_likes_insert on public.comment_likes for insert
  with check (user_id is null or user_id = auth.uid());
drop policy if exists follows_insert on public.case_follows;
create policy follows_insert on public.case_follows for insert
  with check (user_id is null or user_id = auth.uid());
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert
  with check (user_id is null or user_id = auth.uid());
drop policy if exists blocks_insert on public.blocks;
create policy blocks_insert on public.blocks for insert
  with check (user_id is null or user_id = auth.uid());

-- Owners can edit/delete their own account rows. Anonymous rows stay
-- immutable (no owner to prove), demo rows can never be touched by clients.
drop policy if exists cases_update on public.cases;
create policy cases_update on public.cases for update
  using (user_id = auth.uid() and is_demo = false)
  with check (user_id = auth.uid() and is_demo = false);
drop policy if exists cases_delete on public.cases;
create policy cases_delete on public.cases for delete
  using (user_id = auth.uid() and is_demo = false);
drop policy if exists votes_update on public.votes;
create policy votes_update on public.votes for update
  using (user_id = auth.uid() and is_demo = false)
  with check (user_id = auth.uid() and is_demo = false);
drop policy if exists votes_delete on public.votes;
create policy votes_delete on public.votes for delete
  using (user_id = auth.uid() and is_demo = false);
drop policy if exists comments_update on public.comments;
create policy comments_update on public.comments for update
  using (user_id = auth.uid() and is_demo = false)
  with check (user_id = auth.uid() and is_demo = false);
drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments for delete
  using (user_id = auth.uid() and is_demo = false);

-- Undo like/follow/block: anonymous rows by bearer id (v1 model), account
-- rows only by their owner.
drop policy if exists reason_likes_delete on public.reason_likes;
create policy reason_likes_delete on public.reason_likes for delete
  using (user_id is null or user_id = auth.uid());
drop policy if exists comment_likes_delete on public.comment_likes;
create policy comment_likes_delete on public.comment_likes for delete
  using (user_id is null or user_id = auth.uid());
drop policy if exists follows_delete on public.case_follows;
create policy follows_delete on public.case_follows for delete
  using (user_id is null or user_id = auth.uid());
drop policy if exists blocks_delete on public.blocks;
create policy blocks_delete on public.blocks for delete
  using (user_id is null or user_id = auth.uid());

-- Signed-in users can read their own reports/blocks; still no public read.
drop policy if exists reports_read_own on public.reports;
create policy reports_read_own on public.reports for select
  using (user_id = auth.uid());
drop policy if exists blocks_read_own on public.blocks;
create policy blocks_read_own on public.blocks for select
  using (user_id is null or user_id = auth.uid());

-- API access grants (RLS policies above still control row access)
grant select, insert, update, delete on public.cases, public.votes, public.comments,
  public.reason_likes, public.comment_likes, public.case_follows,
  public.reports, public.blocks, public.profiles to anon, authenticated;
grant select on public.activity to anon, authenticated;

-- ============================================================================
-- SECURITY HARDENING (2026-12-30) — identical to
-- supabase/migration-2026-12-30-security-hardening.sql, appended so a fresh
-- install (schema.sql then seed.sql) lands in the hardened state. The base
-- definitions above that it supersedes (claim_anonymous, bearer-id delete
-- policies, owner updates, actor_id in activity) are dropped/replaced below.
-- ============================================================================
-- Spend Court — security hardening migration (2026-12-30)
-- ============================================================================
-- WHY: the old model used a random localStorage id as a bearer token, and
-- that id was publicly readable (author_id / voter_id / ...), so anyone could
-- harvest it and claim that person's rows into their own account
-- (claim_anonymous), impersonate any actor id on insert, delete other
-- people's anonymous likes/follows/blocks, read anonymous blocks, edit
-- closes_at/verdict inputs as case owner, and mint fresh ids to bypass
-- one-vote and rate limits.
--
-- NEW MODEL: Supabase anonymous auth. Every visitor silently gets a real
-- auth session (guest uid); adding an email converts the SAME uid into a
-- permanent account, so guest cases/votes/follows stay theirs with no claim
-- step. Identity columns are forced to auth.uid() by trigger, timestamps and
-- closes_at are server-set, content is immutable from clients, and the
-- public uid is just a pseudonym — knowing it grants nothing.
--
-- DEPLOY ORDER (important):
--   1. Supabase dashboard -> Authentication -> Providers: enable
--      "Anonymous sign-ins". Keep Email provider + email confirmations on.
--   2. Deploy the new client FIRST (it works against the old schema:
--      it sends author_id/user_id = guest uid explicitly).
--   3. Run this migration in the SQL Editor.
--   4. Run the two-account A/B checklist in README.md with fake data.
-- Old cached clients can still READ after step 3; their writes fail until
-- refresh (they have no auth session). Legacy anonymous rows (user_id null)
-- stay public and readable; they can no longer be claimed, edited or
-- deleted by clients — moderation via dashboard/service role only.
-- Seeded 例 rows (is_demo) are untouched and clients still cannot create,
-- vote on, comment on, like, follow or report them.
--
-- Idempotent: safe to re-run. Wrapped in a transaction; if a unique index
-- fails because duplicate account rows already exist, everything rolls back
-- and the preflight queries in README.md show the duplicates to clean first.
-- ============================================================================

begin;

-- ============ 1. Identity defaults (server-side, from the auth session) ====
alter table public.cases         alter column author_id   set default (auth.uid()::text);
alter table public.cases         alter column user_id     set default auth.uid();
alter table public.votes         alter column voter_id    set default (auth.uid()::text);
alter table public.votes         alter column user_id     set default auth.uid();
alter table public.comments      alter column author_id   set default (auth.uid()::text);
alter table public.comments      alter column user_id     set default auth.uid();
alter table public.reason_likes  alter column liker_id    set default (auth.uid()::text);
alter table public.reason_likes  alter column user_id     set default auth.uid();
alter table public.comment_likes alter column liker_id    set default (auth.uid()::text);
alter table public.comment_likes alter column user_id     set default auth.uid();
alter table public.case_follows  alter column follower_id set default (auth.uid()::text);
alter table public.case_follows  alter column user_id     set default auth.uid();
alter table public.reports       alter column reporter_id set default (auth.uid()::text);
alter table public.reports       alter column user_id     set default auth.uid();
alter table public.blocks        alter column blocker_id  set default (auth.uid()::text);
alter table public.blocks        alter column user_id     set default auth.uid();

-- ============ 2. Insert guards: force identity, server timestamps, ========
-- ============    validate targets, block self-dealing / demo mixing ======
-- Trusted operator roles (postgres / service_role in dashboard & seed) pass
-- through untouched; API roles (anon / authenticated) are fully guarded.
create or replace function public.guard_insert() returns trigger
language plpgsql set search_path = '' as $$
declare
  uid uuid := auth.uid();
  parent_case uuid;
  parent_demo boolean;
  depth int;
begin
  if current_user not in ('anon', 'authenticated') then
    return new;  -- operator / seed / moderation path
  end if;
  if uid is null then
    raise exception 'not_signed_in' using errcode = 'P0001';
  end if;

  if tg_table_name = 'cases' then
    new.is_demo    := false;
    new.user_id    := uid;
    new.author_id  := uid::text;
    new.created_at := now();
    new.closes_at  := now() + interval '6 hours';
    new.item       := trim(new.item);
    new.plea       := trim(new.plea);
    new.alternative := nullif(trim(coalesce(new.alternative, '')), '');
    if char_length(new.item) < 2 or char_length(new.plea) < 2 then
      raise exception 'too_short' using errcode = 'P0001';
    end if;

  elsif tg_table_name = 'votes' then
    new.is_demo    := false;
    new.user_id    := uid;
    new.voter_id   := uid::text;
    new.created_at := now();
    new.reason     := trim(new.reason);
    if char_length(new.reason) < 2 then
      raise exception 'too_short' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.cases c where c.id = new.case_id
                and (c.is_demo or c.closes_at <= now()
                     or c.user_id = uid or c.author_id = uid::text)) then
      raise exception 'case_not_votable' using errcode = 'P0001';
    end if;

  elsif tg_table_name = 'comments' then
    new.is_demo    := false;
    new.user_id    := uid;
    new.author_id  := uid::text;
    new.created_at := now();
    new.body       := trim(new.body);
    if char_length(new.body) < 1 then
      raise exception 'too_short' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.cases c
                where c.id = new.case_id and c.is_demo) then
      raise exception 'demo_target' using errcode = 'P0001';
    end if;
    if new.parent_id is not null then
      select c.case_id, c.is_demo into parent_case, parent_demo
        from public.comments c where c.id = new.parent_id;
      if parent_case is null or parent_case <> new.case_id or parent_demo then
        raise exception 'bad_parent' using errcode = 'P0001';
      end if;
      with recursive chain(id, parent_id, d) as (
        select c.id, c.parent_id, 1 from public.comments c where c.id = new.parent_id
        union all
        select c.id, c.parent_id, chain.d + 1
          from public.comments c join chain on c.id = chain.parent_id
         where chain.d < 20
      ) select max(d) into depth from chain;
      if coalesce(depth, 0) >= 10 then
        raise exception 'too_deep' using errcode = 'P0001';
      end if;
    end if;

  elsif tg_table_name = 'reason_likes' then
    new.user_id    := uid;
    new.liker_id   := uid::text;
    new.created_at := now();
    if exists (select 1 from public.votes v where v.id = new.vote_id
                and (v.is_demo or v.user_id = uid or v.voter_id = uid::text)) then
      raise exception 'bad_target' using errcode = 'P0001';
    end if;

  elsif tg_table_name = 'comment_likes' then
    new.user_id    := uid;
    new.liker_id   := uid::text;
    new.created_at := now();
    if exists (select 1 from public.comments c where c.id = new.comment_id
                and (c.is_demo or c.user_id = uid or c.author_id = uid::text)) then
      raise exception 'bad_target' using errcode = 'P0001';
    end if;

  elsif tg_table_name = 'case_follows' then
    new.user_id     := uid;
    new.follower_id := uid::text;
    new.created_at  := now();
    if exists (select 1 from public.cases c
                where c.id = new.case_id and c.is_demo) then
      raise exception 'demo_target' using errcode = 'P0001';
    end if;

  elsif tg_table_name = 'reports' then
    new.user_id     := uid;
    new.reporter_id := uid::text;
    new.created_at  := now();
    new.reason      := nullif(trim(coalesce(new.reason, '')), '');
    if (new.target_type = 'case' and not exists (
          select 1 from public.cases c where c.id = new.target_id and not c.is_demo))
       or (new.target_type = 'vote' and not exists (
          select 1 from public.votes v where v.id = new.target_id and not v.is_demo))
       or (new.target_type = 'comment' and not exists (
          select 1 from public.comments c where c.id = new.target_id and not c.is_demo)) then
      raise exception 'bad_target' using errcode = 'P0001';
    end if;

  elsif tg_table_name = 'blocks' then
    new.user_id    := uid;
    new.blocker_id := uid::text;
    new.created_at := now();
    if new.blocked_id = uid::text
       or new.blocked_id like 'demo-%'
       or not (exists (select 1 from public.cases    c where c.author_id = new.blocked_id)
            or exists (select 1 from public.comments c where c.author_id = new.blocked_id)
            or exists (select 1 from public.votes    v where v.voter_id  = new.blocked_id)) then
      raise exception 'bad_target' using errcode = 'P0001';
    end if;
  end if;

  return new;
end $$;
revoke all on function public.guard_insert() from public, anon, authenticated;

-- Guard triggers fire before rate-limit triggers (alphabetical order),
-- so rate limits count the forced identity, never a supplied one.
drop trigger if exists cases_a_guard on public.cases;
create trigger cases_a_guard before insert on public.cases
  for each row execute function public.guard_insert();
drop trigger if exists votes_a_guard on public.votes;
create trigger votes_a_guard before insert on public.votes
  for each row execute function public.guard_insert();
drop trigger if exists comments_a_guard on public.comments;
create trigger comments_a_guard before insert on public.comments
  for each row execute function public.guard_insert();
drop trigger if exists reason_likes_a_guard on public.reason_likes;
create trigger reason_likes_a_guard before insert on public.reason_likes
  for each row execute function public.guard_insert();
drop trigger if exists comment_likes_a_guard on public.comment_likes;
create trigger comment_likes_a_guard before insert on public.comment_likes
  for each row execute function public.guard_insert();
drop trigger if exists follows_a_guard on public.case_follows;
create trigger follows_a_guard before insert on public.case_follows
  for each row execute function public.guard_insert();
drop trigger if exists reports_a_guard on public.reports;
create trigger reports_a_guard before insert on public.reports
  for each row execute function public.guard_insert();
drop trigger if exists blocks_a_guard on public.blocks;
create trigger blocks_a_guard before insert on public.blocks
  for each row execute function public.guard_insert();

-- The old votes_open trigger is subsumed by guard_insert (open + not demo
-- + not own case). Drop it so there is one source of truth.
drop trigger if exists votes_open on public.votes;
drop function if exists public.case_must_be_open();

-- ============ 3. Rate limits on EVERY write table =========================
-- Per-uid limits (identity is forced first) plus generous global hourly
-- circuit-breakers that only a script flood should ever hit. Tune in place.
create or replace function public.rate_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  lim int; global_lim int; n int; g int;
begin
  -- SECURITY DEFINER: current_user is the function owner here, so detect
  -- operator/seed inserts by the absence of an auth session instead.
  -- (The anon role cannot insert at all: no grant, no policy.)
  if auth.uid() is null then
    return new;
  end if;
  if tg_table_name = 'cases' then
    lim := 5;    global_lim := 500;
    select count(*) into n from public.cases
     where user_id = new.user_id and created_at > now() - interval '1 hour';
    select count(*) into g from public.cases
     where not is_demo and created_at > now() - interval '1 hour';
  elsif tg_table_name = 'votes' then
    lim := 60;   global_lim := 10000;
    select count(*) into n from public.votes
     where user_id = new.user_id and created_at > now() - interval '1 hour';
    select count(*) into g from public.votes
     where not is_demo and created_at > now() - interval '1 hour';
  elsif tg_table_name = 'comments' then
    lim := 30;   global_lim := 3000;
    select count(*) into n from public.comments
     where user_id = new.user_id and created_at > now() - interval '1 hour';
    select count(*) into g from public.comments
     where not is_demo and created_at > now() - interval '1 hour';
  elsif tg_table_name in ('reason_likes', 'comment_likes') then
    lim := 120;  global_lim := 20000;
    if tg_table_name = 'reason_likes' then
      select count(*) into n from public.reason_likes
       where user_id = new.user_id and created_at > now() - interval '1 hour';
      select count(*) into g from public.reason_likes
       where created_at > now() - interval '1 hour';
    else
      select count(*) into n from public.comment_likes
       where user_id = new.user_id and created_at > now() - interval '1 hour';
      select count(*) into g from public.comment_likes
       where created_at > now() - interval '1 hour';
    end if;
  elsif tg_table_name = 'case_follows' then
    lim := 60;   global_lim := 5000;
    select count(*) into n from public.case_follows
     where user_id = new.user_id and created_at > now() - interval '1 hour';
    select count(*) into g from public.case_follows
     where created_at > now() - interval '1 hour';
  elsif tg_table_name = 'reports' then
    lim := 20;   global_lim := 1000;
    select count(*) into n from public.reports
     where user_id = new.user_id and created_at > now() - interval '1 hour';
    select count(*) into g from public.reports
     where created_at > now() - interval '1 hour';
  elsif tg_table_name = 'blocks' then
    lim := 30;   global_lim := 1000;
    select count(*) into n from public.blocks
     where user_id = new.user_id and created_at > now() - interval '1 hour';
    select count(*) into g from public.blocks
     where created_at > now() - interval '1 hour';
  else
    return new;
  end if;
  if n >= lim or g >= global_lim then
    raise exception 'rate_limited: slow down' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.rate_limit() from public, anon, authenticated;

drop trigger if exists cases_rate on public.cases;
drop trigger if exists cases_z_rate on public.cases;
create trigger cases_z_rate before insert on public.cases
  for each row execute function public.rate_limit();
drop trigger if exists votes_rate on public.votes;
drop trigger if exists votes_z_rate on public.votes;
create trigger votes_z_rate before insert on public.votes
  for each row execute function public.rate_limit();
drop trigger if exists comments_rate on public.comments;
drop trigger if exists comments_z_rate on public.comments;
create trigger comments_z_rate before insert on public.comments
  for each row execute function public.rate_limit();
drop trigger if exists reason_likes_z_rate on public.reason_likes;
create trigger reason_likes_z_rate before insert on public.reason_likes
  for each row execute function public.rate_limit();
drop trigger if exists comment_likes_z_rate on public.comment_likes;
create trigger comment_likes_z_rate before insert on public.comment_likes
  for each row execute function public.rate_limit();
drop trigger if exists follows_z_rate on public.case_follows;
create trigger follows_z_rate before insert on public.case_follows
  for each row execute function public.rate_limit();
drop trigger if exists reports_z_rate on public.reports;
create trigger reports_z_rate before insert on public.reports
  for each row execute function public.rate_limit();
drop trigger if exists blocks_z_rate on public.blocks;
create trigger blocks_z_rate before insert on public.blocks
  for each row execute function public.rate_limit();

-- ============ 4. Profiles: permanent accounts only, no impersonation ======
-- Guest (anonymous) users get no profile/judge name. Reserved names are
-- rejected so nobody can pose as admin/official. updated_at is server-set.
create or replace function public.guard_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.id <> old.id then
    raise exception 'immutable_id' using errcode = 'P0001';
  end if;
  new.judge_name := trim(new.judge_name);
  if char_length(new.judge_name) between 2 and 24
     and lower(new.judge_name) in ('admin','administrator','moderator','mod',
           'official','spend court','spendcourt','support','system','staff',
           'owner','judge') then
    raise exception 'reserved_name' using errcode = 'P0001';
  end if;
  if new.judge_name ~ '[<>\r\n\t]' or lower(new.judge_name) like '%http%' then
    raise exception 'bad_name' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
    new.updated_at := now();
  else
    new.created_at := now();
    new.updated_at := now();
  end if;
  return new;
end $$;
revoke all on function public.guard_profile() from public, anon, authenticated;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.guard_profile();

-- Auto-profile only for permanent users; sanitize metadata judge_name so a
-- hostile/long/reserved value can never break or hijack account creation.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  wanted text := trim(coalesce(new.raw_user_meta_data->>'judge_name', ''));
begin
  if coalesce(new.is_anonymous, false) then
    return new;  -- guests have no judge name until they add an email
  end if;
  if char_length(wanted) not between 2 and 24
     or lower(wanted) in ('admin','administrator','moderator','mod',
           'official','spend court','spendcourt','support','system','staff',
           'owner','judge')
     or wanted ~ '[<>\r\n\t]' or lower(wanted) like '%http%' then
    wanted := 'Judge ' || upper(substr(new.id::text, 1, 4));
  end if;
  insert into public.profiles (id, judge_name) values (new.id, wanted)
  on conflict (id) do nothing;
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Remove any profiles accidentally created for guest users during the
-- client-first deploy window (converted accounts are no longer anonymous).
delete from public.profiles p
 using auth.users u
 where p.id = u.id and coalesce(u.is_anonymous, false);

-- ============ 5. Kill the harvest-and-claim hole ==========================
-- Anonymous ids were public, so claim_anonymous let anyone who copied an id
-- steal that person's rows. Guest->account conversion now keeps the same
-- uid, so claiming is unnecessary. Legacy rows stay readable, unclaimable.
drop function if exists public.claim_anonymous(text);

-- ============ 6. One-person-one-row uniques (account level) ===============
create unique index if not exists votes_case_user_uniq
  on public.votes (case_id, user_id) where user_id is not null;
create unique index if not exists reason_likes_vote_user_uniq
  on public.reason_likes (vote_id, user_id) where user_id is not null;
create unique index if not exists comment_likes_comment_user_uniq
  on public.comment_likes (comment_id, user_id) where user_id is not null;
create unique index if not exists follows_case_user_uniq
  on public.case_follows (case_id, user_id) where user_id is not null;
create index if not exists reports_user_idx on public.reports (user_id, created_at desc);
create index if not exists blocks_user_idx  on public.blocks (user_id, created_at desc);

-- Comment parent must belong to the same case (composite FK; guard trigger
-- also checks). NOT VALID first so legacy bad rows cannot block the whole
-- migration; validation is attempted and only warned about if it fails.
create unique index if not exists comments_id_case_uniq
  on public.comments (id, case_id);
do $$
begin
  if not exists (select 1 from pg_constraint
                  where conname = 'comments_parent_same_case'
                    and conrelid = 'public.comments'::regclass) then
    alter table public.comments
      add constraint comments_parent_same_case
      foreign key (parent_id, case_id)
      references public.comments (id, case_id) on delete cascade
      not valid;
  end if;
  begin
    alter table public.comments validate constraint comments_parent_same_case;
  exception when others then
    raise notice 'comments_parent_same_case left NOT VALID: clean legacy cross-case parents, then VALIDATE CONSTRAINT';
  end;
end $$;

-- ============ 7. Activity view: no actor ids, RLS-respecting ==============
drop view if exists public.activity;
create view public.activity with (security_invoker = true) as
  select 'vote'::text as kind, v.case_id,
         v.verdict as detail, v.is_demo, v.created_at
    from public.votes v
  union all
  select 'comment', c.case_id, left(c.body, 80), c.is_demo, c.created_at
    from public.comments c
  union all
  select 'case', c.id, c.item, c.is_demo, c.created_at
    from public.cases c
  union all
  select 'verdict', c.id,
         case when coalesce(a.approve,0) > coalesce(a.reject,0)
              then 'approved' else 'rejected' end,
         c.is_demo, c.closes_at
    from public.cases c
    left join (
      select case_id,
             count(*) filter (where verdict='approve') as approve,
             count(*) filter (where verdict='reject')  as reject
        from public.votes group by case_id
    ) a on a.case_id = c.id
   where c.closes_at <= now();

-- ============ 8. RLS: identity-bound writes, immutable content ============
alter table public.cases         enable row level security;
alter table public.votes         enable row level security;
alter table public.comments      enable row level security;
alter table public.reason_likes  enable row level security;
alter table public.comment_likes enable row level security;
alter table public.case_follows  enable row level security;
alter table public.reports       enable row level security;
alter table public.blocks        enable row level security;
alter table public.profiles      enable row level security;

-- Public read is the product (cases/votes/comments/judge names). The uid in
-- author_id/user_id is a pseudonym, not a credential.
drop policy if exists cases_read on public.cases;
create policy cases_read on public.cases for select to anon, authenticated using (true);
drop policy if exists votes_read on public.votes;
create policy votes_read on public.votes for select to anon, authenticated using (true);
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select to anon, authenticated using (true);
drop policy if exists reason_likes_read on public.reason_likes;
create policy reason_likes_read on public.reason_likes for select to anon, authenticated using (true);
drop policy if exists comment_likes_read on public.comment_likes;
create policy comment_likes_read on public.comment_likes for select to anon, authenticated using (true);
drop policy if exists follows_read on public.case_follows;
drop policy if exists case_follows_read on public.case_follows;
create policy case_follows_read on public.case_follows for select to anon, authenticated using (true);
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to anon, authenticated using (true);

-- Reports/blocks: strictly own rows (old blocks policy exposed anonymous
-- blocks to everyone via user_id is null).
drop policy if exists reports_read_own on public.reports;
create policy reports_read_own on public.reports for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists blocks_read_own on public.blocks;
create policy blocks_read_own on public.blocks for select to authenticated
  using (user_id = (select auth.uid()));

-- Inserts: authenticated (guest or permanent) only, as yourself only.
-- (Guard triggers also force these values; RLS is the second lock.)
drop policy if exists cases_insert on public.cases;
create policy cases_insert on public.cases for insert to authenticated
  with check (is_demo = false and user_id = (select auth.uid())
              and author_id = (select auth.uid())::text);
drop policy if exists votes_insert on public.votes;
create policy votes_insert on public.votes for insert to authenticated
  with check (is_demo = false and user_id = (select auth.uid())
              and voter_id = (select auth.uid())::text);
drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated
  with check (is_demo = false and user_id = (select auth.uid())
              and author_id = (select auth.uid())::text);
drop policy if exists reason_likes_insert on public.reason_likes;
create policy reason_likes_insert on public.reason_likes for insert to authenticated
  with check (user_id = (select auth.uid())
              and liker_id = (select auth.uid())::text);
drop policy if exists comment_likes_insert on public.comment_likes;
create policy comment_likes_insert on public.comment_likes for insert to authenticated
  with check (user_id = (select auth.uid())
              and liker_id = (select auth.uid())::text);
drop policy if exists follows_insert on public.case_follows;
create policy follows_insert on public.case_follows for insert to authenticated
  with check (user_id = (select auth.uid())
              and follower_id = (select auth.uid())::text);
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated
  with check (user_id = (select auth.uid())
              and reporter_id = (select auth.uid())::text);
drop policy if exists blocks_insert on public.blocks;
create policy blocks_insert on public.blocks for insert to authenticated
  with check (user_id = (select auth.uid())
              and blocker_id = (select auth.uid())::text);

-- Profiles: permanent accounts only (is_anonymous claim must be false).
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = (select auth.uid())
              and coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false);
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())
         and coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false)
  with check (id = (select auth.uid())
         and coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false);

-- Content is immutable from clients: no update policies for
-- cases/votes/comments (owner could previously rewrite price, plea,
-- closes_at, verdict inputs, identity and timestamps).
drop policy if exists cases_update on public.cases;
drop policy if exists votes_update on public.votes;
drop policy if exists comments_update on public.comments;

-- Deletes: strictly own account/guest rows, never demo, never legacy
-- anonymous rows (user_id null matches nobody).
drop policy if exists cases_delete on public.cases;
create policy cases_delete on public.cases for delete to authenticated
  using (user_id = (select auth.uid()) and is_demo = false);
drop policy if exists votes_delete on public.votes;
create policy votes_delete on public.votes for delete to authenticated
  using (user_id = (select auth.uid()) and is_demo = false);
drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments for delete to authenticated
  using (user_id = (select auth.uid()) and is_demo = false);
drop policy if exists reason_likes_delete on public.reason_likes;
create policy reason_likes_delete on public.reason_likes for delete to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists comment_likes_delete on public.comment_likes;
create policy comment_likes_delete on public.comment_likes for delete to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists follows_delete on public.case_follows;
create policy follows_delete on public.case_follows for delete to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists blocks_delete on public.blocks;
create policy blocks_delete on public.blocks for delete to authenticated
  using (user_id = (select auth.uid()));

-- ============ 9. Column-level grants (least privilege) ====================
-- Clients can never supply id / is_demo / created_at / closes_at, can only
-- update judge_name, and the anon (no-session) role is read-only.
revoke all on public.cases, public.votes, public.comments,
  public.reason_likes, public.comment_likes, public.case_follows,
  public.reports, public.blocks, public.profiles from anon, authenticated;
revoke all on public.activity from anon, authenticated;

grant select on public.cases, public.votes, public.comments,
  public.reason_likes, public.comment_likes, public.case_follows,
  public.profiles, public.activity to anon, authenticated;
grant select on public.reports, public.blocks to authenticated;

grant insert (item, price, currency, plea, alternative, urgency, author_id, user_id)
  on public.cases to authenticated;
grant insert (case_id, voter_id, user_id, verdict, reason)
  on public.votes to authenticated;
grant insert (case_id, parent_id, author_id, user_id, body)
  on public.comments to authenticated;
grant insert (vote_id, liker_id, user_id)
  on public.reason_likes to authenticated;
grant insert (comment_id, liker_id, user_id)
  on public.comment_likes to authenticated;
grant insert (case_id, follower_id, user_id)
  on public.case_follows to authenticated;
grant insert (reporter_id, user_id, target_type, target_id, reason)
  on public.reports to authenticated;
grant insert (blocker_id, user_id, blocked_id)
  on public.blocks to authenticated;
grant insert (id, judge_name) on public.profiles to authenticated;
grant update (judge_name) on public.profiles to authenticated;

grant delete on public.cases, public.votes, public.comments,
  public.reason_likes, public.comment_likes, public.case_follows,
  public.blocks to authenticated;
-- No client update/delete on reports; no client writes at all for anon role.

commit;
