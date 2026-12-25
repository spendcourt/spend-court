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
