"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { DEMO_CASES } from "@/lib/demo-data";
import { ensureGuestSession, isPermanent, legacyAnonId, supabase } from "@/lib/supabase";
import {
  money, timeLeft, verdictOf,
  type ActivityRow, type CaseRow, type CommentRow, type Currency,
  type ProfileRow, type Urgency, type Verdict, type VoteRow,
} from "@/lib/types";

type Tab = "vote" | "ask" | "feed" | "mine";
type MineView = "cases" | "votes" | "following" | "verdicts";

const URGENCY_KANJI: Record<Urgency, string> = { now: "急", soon: "待", later: "緩" };

/** Hanko stamp (判子) — vermillion rounded square, white 言 (speech) in mincho. */
function CommentIcon({ size = 18 }: { size?: number }) {
  return (
    <svg className="comment-icon" width={size} height={size} viewBox="0 0 24 24"
      aria-hidden="true" focusable="false">
      <rect x="2.4" y="2.4" width="19.2" height="19.2" rx="4.2" fill="#c7331d" />
      <text x="12" y="17.4" textAnchor="middle" fontSize="14.5" fill="#faf7f0"
        fontFamily="'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',Georgia,serif"
        fontWeight="600">言</text>
    </svg>
  );
}

/** Japanese minimal icon set — thin ink strokes, vermillion/ai-iro, kanji hanko. No emoji UI. */
const MINCHO = "'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',Georgia,serif";
function Hanko({ char, size = 18, color = "#c7331d" }: { char: string; size?: number; color?: string }) {
  return (
    <svg className="hanko-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="2.4" y="2.4" width="19.2" height="19.2" rx="4.2" fill={color} />
      <text x="12" y="17.4" textAnchor="middle" fontSize="14.5" fill="#faf7f0" fontFamily={MINCHO} fontWeight="600">{char}</text>
    </svg>
  );
}
function Line({ d, size = 18, fill = "none" }: { d: string; size?: number; fill?: string }) {
  return (
    <svg className="line-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"
      fill={fill} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const HeartIcon = ({ on = false }: { on?: boolean }) => (
  <Line fill={on ? "#c7331d" : "none"} d="M12 20s-7.5-4.6-9.3-9C1.3 7.7 3.2 4.5 6.4 4.5c2 0 3.7 1.1 5.6 3.4 1.9-2.3 3.6-3.4 5.6-3.4 3.2 0 5.1 3.2 3.7 6.5C19.5 15.4 12 20 12 20z" />
);
const FlagIcon = () => <Line d="M5 21V4m0 1h11l-2.5 3.5L16 12H5" />;
const BellIcon = ({ off = false }: { off?: boolean }) => (
  <svg className="line-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15L6 16zM10 21a2.2 2.2 0 0 0 4 0" />
    {off && <path d="M4 4l16 16" stroke="#c7331d" />}
  </svg>
);
const CameraIcon = () => (
  <svg className="line-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="7" width="18" height="13" rx="2" /><circle cx="12" cy="13.5" r="3.5" /><path d="M8 7l1.5-2.5h5L16 7" />
  </svg>
);
const ThreadIcon = () => (
  <svg className="line-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <circle cx="12" cy="12" r="4" /><path d="M16 12a4 4 0 1 1-1.2 2.9M12 8c5 0 8 2.7 8 6.5 0 3-2 5-4.5 5" />
  </svg>
);
const ReplyIcon = () => <Line d="M9 6L4 11l5 5M4 11h9a7 7 0 0 1 7 7v1" />;
const SendIcon = () => <Line d="M4 12h15M13 5l7 7-7 7" />;
const BlockIcon = () => (
  <svg className="line-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" /><path d="M5.5 5.5l13 13" stroke="#c7331d" />
  </svg>
);
const TrashIcon = () => <Line d="M4 7h16M9 7V4h6v3m-8 0l1 13h8l1-13" />;
const ScalesIcon = ({ size = 18 }: { size?: number }) => (
  <svg className="line-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 4v13M7 20h10M12 6H5m7 0h7M5 6l-2.5 6a3.6 3.6 0 0 0 5 0L5 6zm14 0l-2.5 6a3.6 3.6 0 0 0 5 0L19 6z" />
  </svg>
);
const Maru = ({ size = 20 }: { size?: number }) => (
  <svg className="line-icon maru" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#2e4460" strokeWidth="2.4">
    <circle cx="12" cy="12" r="8.5" />
  </svg>
);
const Batsu = ({ size = 20 }: { size?: number }) => (
  <svg className="line-icon batsu" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="#c7331d" strokeWidth="2.4" strokeLinecap="round">
    <path d="M5 5l14 14M19 5L5 19" />
  </svg>
);

function demoCases(): CaseRow[] {
  const now = Date.now();
  return DEMO_CASES.map((d, i) => ({
    ...d,
    alternative: d.alternative,
    author_id: `demo-author-${i + 1}`,
    created_at: new Date(now - (i % 5) * 3_600_000).toISOString(),
    closes_at: new Date(now + (6 - (i % 5)) * 3_600_000).toISOString(),
  }));
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("vote");
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [votes, setVotes] = useState<Record<string, VoteRow[]>>({});
  const [comments, setComments] = useState<Record<string, CommentRow[]>>({});
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [follows, setFollows] = useState<Set<string>>(new Set());
  const [blocked, setBlocked] = useState<Set<string>>(new Set());
  const [myVotes, setMyVotes] = useState<Record<string, Verdict>>({});
  const [pending, setPending] = useState<Record<string, Verdict>>({});
  const [reasonDraft, setReasonDraft] = useState<Record<string, string>>({});
  const [commentDraft, setCommentDraft] = useState<Record<string, string>>({});
  const [replyTo, setReplyTo] = useState<Record<string, string | null>>({});
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");
  const [live, setLive] = useState(false);
  const [me, setMe] = useState(""); // legacy localStorage id, UI recognition only
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const user = isPermanent(sessionUser) ? sessionUser : null;
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [mineView, setMineView] = useState<MineView>("cases");
  const userIdRef = useRef<string | null>(null);
  const uid = sessionUser?.id ?? null; // guest or permanent uid; RLS binds writes to it
  const actor = uid ?? me;

  const say = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 2600); };

  const load = useCallback(async (myId: string, uidArg: string | null = null) => {
    const db = supabase();
    if (!db) {
      setCases(demoCases());
      setActivity(DEMO_CASES.slice(0, 12).map((d) => ({
        kind: "case", case_id: d.id, detail: d.item,
        is_demo: true, created_at: new Date().toISOString(),
      })));
      return;
    }
    setLive(true);
    const [{ data: caseRows }, { data: voteRows }, { data: commentRows },
           { data: followRows }, { data: actRows }, { data: blockRows },
           { data: profileRows }] =
      await Promise.all([
        db.from("cases").select("id,item,price,currency,plea,alternative,urgency,author_id,user_id,is_demo,created_at,closes_at")
          .order("created_at", { ascending: false }).limit(100),
        db.from("votes").select("id,case_id,voter_id,user_id,verdict,reason,is_demo,created_at")
          .order("created_at", { ascending: false }).limit(1000),
        db.from("comments").select("id,case_id,parent_id,author_id,user_id,body,is_demo,created_at")
          .order("created_at", { ascending: true }).limit(1000),
        uidArg
          ? db.from("case_follows").select("case_id").eq("user_id", uidArg)
          : Promise.resolve({ data: [] as { case_id: string }[] }),
        db.from("activity").select("kind,case_id,detail,is_demo,created_at")
          .order("created_at", { ascending: false }).limit(50),
        uidArg
          ? db.from("blocks").select("blocked_id").eq("user_id", uidArg)
          : Promise.resolve({ data: [] as { blocked_id: string }[] }),
        db.from("profiles").select("id,judge_name,created_at,updated_at").limit(1000),
      ]);
    setProfiles(Object.fromEntries(
      (profileRows ?? []).map((pr) => [pr.id, pr.judge_name])));

    const counts = new Map<string, { a: number; r: number }>();
    const byCaseVotes: Record<string, VoteRow[]> = {};
    const mine: Record<string, Verdict> = {};
    for (const v of voteRows ?? []) {
      const c = counts.get(v.case_id) ?? { a: 0, r: 0 };
      if (v.verdict === "approve") c.a++; else c.r++;
      counts.set(v.case_id, c);
      (byCaseVotes[v.case_id] ??= []).push({ ...v, likes: 0, liked_by_me: false });
      if (v.voter_id === myId || (uidArg && (v.voter_id === uidArg || v.user_id === uidArg))) mine[v.case_id] = v.verdict;
    }
    // reason likes
    const voteIds = (voteRows ?? []).map((v) => v.id);
    if (voteIds.length) {
      const { data: likes } = await db.from("reason_likes")
        .select("vote_id,user_id").in("vote_id", voteIds);
      const likeMap = new Map<string, { n: number; me: boolean }>();
      for (const l of likes ?? []) {
        const e = likeMap.get(l.vote_id) ?? { n: 0, me: false };
        e.n++; if (uidArg && l.user_id === uidArg) e.me = true;
        likeMap.set(l.vote_id, e);
      }
      for (const list of Object.values(byCaseVotes))
        for (const v of list) {
          const e = likeMap.get(v.id);
          if (e) { v.likes = e.n; v.liked_by_me = e.me; }
        }
    }

    const byCaseComments: Record<string, CommentRow[]> = {};
    const commentMap = new Map<string, CommentRow>();
    for (const c of commentRows ?? [])
      commentMap.set(c.id, { ...c, likes: 0, liked_by_me: false, replies: [] });
    const commentIds = [...commentMap.keys()];
    if (commentIds.length) {
      const { data: cl } = await db.from("comment_likes")
        .select("comment_id,user_id").in("comment_id", commentIds);
      for (const l of cl ?? []) {
        const c = commentMap.get(l.comment_id);
        if (c) { c.likes++; if (uidArg && l.user_id === uidArg) c.liked_by_me = true; }
      }
    }
    for (const c of commentMap.values()) {
      if (c.parent_id && commentMap.has(c.parent_id))
        commentMap.get(c.parent_id)!.replies.push(c);
      else (byCaseComments[c.case_id] ??= []).push(c);
    }

    setCases((caseRows ?? []).map((c) => ({
      ...c,
      approve_count: counts.get(c.id)?.a ?? 0,
      reject_count: counts.get(c.id)?.r ?? 0,
    })));
    setVotes(byCaseVotes);
    setComments(byCaseComments);
    setMyVotes(mine);
    setFollows(new Set((followRows ?? []).map((f) => f.case_id)));
    setBlocked(new Set((blockRows ?? []).map((b) => b.blocked_id)));
    setActivity((actRows ?? []) as ActivityRow[]);
  }, []);

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("tab");
    if (wanted === "ask" || wanted === "feed" || wanted === "mine") setTab(wanted);
    const id = legacyAnonId();
    setMe(id);
    void load(id);
    const db = supabase();
    if (!db) return;

    // Guest session first (anonymous auth): writes are bound to this uid by
    // RLS. Adding an email converts the same uid, so nothing needs claiming.
    // Judge profile exists only for permanent accounts.
    let cancelled = false;
    async function handleUser(u: User | null) {
      if (cancelled) return;
      setSessionUser(u);
      userIdRef.current = u?.id ?? null;
      if (!isPermanent(u)) { setProfile(null); void load(id, u?.id ?? null); return; }
      const { data: prof } = await db!.from("profiles")
        .select("id,judge_name,created_at,updated_at").eq("id", u!.id).maybeSingle();
      if (prof) setProfile(prof as ProfileRow);
      else {
        const judge = (u!.user_metadata?.judge_name as string | undefined)?.trim().slice(0, 24)
          || `Judge ${u!.id.slice(0, 4).toUpperCase()}`;
        const { data: created } = await db!.from("profiles")
          .upsert({ id: u!.id, judge_name: judge })
          .select("id,judge_name,created_at,updated_at").single();
        if (created) setProfile(created as ProfileRow);
      }
      void load(id, u!.id);
    }
    void ensureGuestSession(db).then((u) => void handleUser(u));
    const { data: authSub } = db.auth.onAuthStateChange((_event, session) => {
      void handleUser(session?.user ?? null);
    });

    const channel = db.channel("spend-court-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "votes" }, () => void load(id, userIdRef.current))
      .on("postgres_changes", { event: "*", schema: "public", table: "comments" }, () => void load(id, userIdRef.current))
      .on("postgres_changes", { event: "*", schema: "public", table: "cases" }, () => void load(id, userIdRef.current))
      .subscribe();
    return () => {
      cancelled = true;
      authSub.subscription.unsubscribe();
      void db.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const isMine = useCallback((c: CaseRow) =>
    c.author_id === me || c.author_id === actor || (!!uid && c.user_id === uid),
  [me, actor, uid]);

  const visible = useMemo(() => {
    let list = cases.filter((c) => !blocked.has(c.author_id));
    if (tab === "mine") {
      if (mineView === "cases") list = list.filter(isMine);
      else if (mineView === "votes") list = list.filter((c) => myVotes[c.id]);
      else if (mineView === "following") list = list.filter((c) => follows.has(c.id));
      else list = list.filter((c) => isMine(c) && verdictOf(c) !== "open");
    }
    if (query.trim())
      list = list.filter((c) =>
        `${c.item} ${c.plea}`.toLowerCase().includes(query.trim().toLowerCase()));
    return list;
  }, [cases, blocked, tab, mineView, isMine, myVotes, follows, query]);

  async function castVote(c: CaseRow) {
    const verdict = pending[c.id];
    const reason = (reasonDraft[c.id] ?? "").trim();
    if (!verdict) return say("○ or × first");
    if (reason.length < 2) return say("Why?");
    if (!c.is_demo && isMine(c)) return say("Your case — strangers vote");
    const db = supabase();
    if (db && !c.is_demo) {
      const { error } = await db.from("votes").insert({
        case_id: c.id, voter_id: actor, user_id: uid, verdict, reason,
      });
      if (error) return say(error.message.includes("rate_limited") ? "Slow down" : "Try again");
      await load(me, uid);
    } else {
      setCases((prev) => prev.map((x) => x.id === c.id ? {
        ...x,
        approve_count: x.approve_count + (verdict === "approve" ? 1 : 0),
        reject_count: x.reject_count + (verdict === "reject" ? 1 : 0),
      } : x));
      setVotes((prev) => ({ ...prev, [c.id]: [
        { id: crypto.randomUUID(), case_id: c.id, voter_id: actor, user_id: uid, verdict, reason,
          is_demo: false, created_at: new Date().toISOString(), likes: 0, liked_by_me: false },
        ...(prev[c.id] ?? []),
      ] }));
    }
    setMyVotes((p) => ({ ...p, [c.id]: verdict }));
    say(verdict === "approve" ? "○ Counted" : "× Counted");
  }

  async function likeReason(v: VoteRow) {
    const db = supabase();
    if (db && !v.is_demo && uid) {
      if (v.liked_by_me)
        await db.from("reason_likes").delete().eq("vote_id", v.id).eq("user_id", uid);
      else await db.from("reason_likes").insert({ vote_id: v.id, liker_id: actor, user_id: uid });
      await load(me, uid);
    } else {
      setVotes((prev) => ({ ...prev, [v.case_id]: (prev[v.case_id] ?? []).map((x) =>
        x.id === v.id ? { ...x, likes: x.likes + (x.liked_by_me ? -1 : 1), liked_by_me: !x.liked_by_me } : x) }));
    }
  }

  async function addComment(c: CaseRow) {
    const body = (commentDraft[c.id] ?? "").trim();
    if (!body) return;
    const parentId = replyTo[c.id] ?? null;
    const db = supabase();
    if (db && !c.is_demo) {
      const { error } = await db.from("comments").insert({
        case_id: c.id, parent_id: parentId, author_id: actor, user_id: uid, body,
      });
      if (error) return say(error.message.includes("rate_limited") ? "Slow down" : "Try again");
      await load(me, uid);
    } else {
      const row: CommentRow = {
        id: crypto.randomUUID(), case_id: c.id, parent_id: parentId, author_id: actor, user_id: uid,
        body, is_demo: false, created_at: new Date().toISOString(),
        likes: 0, liked_by_me: false, replies: [],
      };
      setComments((prev) => {
        const list = [...(prev[c.id] ?? [])];
        if (parentId) {
          const attach = (rows: CommentRow[]): CommentRow[] => rows.map((r) =>
            r.id === parentId ? { ...r, replies: [...r.replies, row] }
              : { ...r, replies: attach(r.replies) });
          return { ...prev, [c.id]: attach(list) };
        }
        return { ...prev, [c.id]: [...list, row] };
      });
    }
    setCommentDraft((p) => ({ ...p, [c.id]: "" }));
    setReplyTo((p) => ({ ...p, [c.id]: null }));
  }

  async function likeComment(c: CaseRow, cm: CommentRow) {
    const db = supabase();
    if (db && !cm.is_demo && uid) {
      if (cm.liked_by_me)
        await db.from("comment_likes").delete().eq("comment_id", cm.id).eq("user_id", uid);
      else await db.from("comment_likes").insert({ comment_id: cm.id, liker_id: actor, user_id: uid });
      await load(me, uid);
    } else {
      const flip = (rows: CommentRow[]): CommentRow[] => rows.map((r) =>
        r.id === cm.id
          ? { ...r, likes: r.likes + (r.liked_by_me ? -1 : 1), liked_by_me: !r.liked_by_me }
          : { ...r, replies: flip(r.replies) });
      setComments((prev) => ({ ...prev, [c.id]: flip(prev[c.id] ?? []) }));
    }
  }

  async function toggleFollow(c: CaseRow) {
    const on = follows.has(c.id);
    const db = supabase();
    if (db && !c.is_demo && uid) {
      if (on)
        await db.from("case_follows").delete().eq("case_id", c.id).eq("user_id", uid);
      else await db.from("case_follows").insert({ case_id: c.id, follower_id: actor, user_id: uid });
    }
    setFollows((prev) => {
      const next = new Set(prev);
      if (on) next.delete(c.id); else next.add(c.id);
      return next;
    });
    say(on ? "Unfollowed" : "Following — verdict in Mine");
  }

  async function report(targetType: "case" | "vote" | "comment", targetId: string, isDemo = false) {
    if (isDemo) return say("例 example");
    const db = supabase();
    if (db && uid) {
      const { error } = await db.from("reports").insert({
        reporter_id: actor, user_id: uid, target_type: targetType, target_id: targetId,
      });
      // Duplicate report (unique key) still means: already in the queue.
      if (error && !error.message.toLowerCase().includes("duplicate"))
        return say(error.message.includes("rate_limited") ? "Slow down" : "Try again");
    }
    say("Reported. Thanks.");
  }

  async function block(authorId: string) {
    const db = supabase();
    if (db && uid) await db.from("blocks").insert({ blocker_id: actor, user_id: uid, blocked_id: authorId });
    setBlocked((prev) => new Set(prev).add(authorId));
    say("Blocked");
  }

  async function deleteCase(c: CaseRow) {
    const db = supabase();
    if (!db || !uid || c.user_id !== uid) return say("Only your own case");
    if (!window.confirm(`Delete “${c.item}”?`)) return;
    const { data, error } = await db.from("cases").delete()
      .eq("id", c.id).eq("user_id", uid).select("id");
    if (error || !data?.length) return say("Try again");
    say("Deleted");
    await load(me, uid);
  }

  const judgeName = (row: { user_id?: string | null }) =>
    row.user_id ? profiles[row.user_id] : undefined;

  function renderComments(c: CaseRow, rows: CommentRow[], depth = 0): React.ReactNode {
    return rows.filter((r) => !blocked.has(r.author_id)).map((cm) => (
      <div key={cm.id} className={depth ? "replies" : undefined}>
        <div className="comment">
          <span aria-label="Comments">{cm.is_demo ? <Hanko char="例" /> : <CommentIcon />}</span>
          <span className="txt">
            {judgeName(cm) && <strong><Hanko char="裁" size={15} /> {judgeName(cm)} </strong>}
            {cm.body}
            {cm.is_demo && <span className="chip demo" style={{ marginLeft: 8 }}>例</span>}
          </span>
          <button className={`like${cm.liked_by_me ? " on" : ""}`}
            onClick={() => void likeComment(c, cm)} aria-label="Like"><HeartIcon on={cm.liked_by_me} /> {cm.likes || ""}</button>
          <button className="reply" onClick={() => {
            setReplyTo((p) => ({ ...p, [c.id]: cm.id }));
            setOpen((p) => new Set(p).add(c.id));
          }} aria-label="Reply"><ReplyIcon /></button>
          <button className="reply" title="Report"
            onClick={() => void report("comment", cm.id, cm.is_demo)} aria-label="Report"><FlagIcon /></button>
        </div>
        {renderComments(c, cm.replies, depth + 1)}
      </div>
    ));
  }

  function caseCard(c: CaseRow) {
    const total = c.approve_count + c.reject_count;
    const pct = total ? Math.round((c.approve_count / total) * 100) : 50;
    const verdict = verdictOf(c);
    const isOpen = open.has(c.id);
    const caseVotes = (votes[c.id] ?? []).filter((v) => !blocked.has(v.voter_id));
    const caseComments = comments[c.id] ?? [];
    return (
      <article className="card" key={c.id}>
        <div className="row">
          <div className="item grow">{c.item}</div>
          <div className="price">{money(c.price, c.currency)}</div>
        </div>
        <p className="plea">“{c.plea}”</p>
        {c.alternative && <p className="alt"><Hanko char="換" size={15} color="#2e4460" /> {c.alternative}</p>}
        <div className="meta">
          {c.is_demo && <span className="chip demo">例</span>}
          {judgeName(c) && <span className="chip"><Hanko char="裁" size={15} /> {judgeName(c)}</span>}
          {isMine(c) && !c.is_demo && <span className="chip"><Hanko char="私" size={15} color="#2e4460" /> Yours</span>}
          <span className="chip"><Hanko char={URGENCY_KANJI[c.urgency]} size={15} /></span>
          <span className="chip">{timeLeft(c.closes_at)}</span>
          <span className="chip"><Hanko char="票" size={15} color="#2e4460" /> {total}</span>
        </div>
        {verdict !== "open" && (
          <div className="stamp-row">
            <span className={`stamp ${verdict}`}>
              {verdict === "approved" ? "承認 APPROVED" : "否決 REJECTED"}
            </span>
          </div>
        )}

        <div className="bar"><div style={{ width: `${pct}%` }} /></div>
        <div className="pcts"><span className="a"><Maru size={15} /> {pct}%</span><span className="r">{100 - pct}% <Batsu size={15} /></span></div>

        {verdict === "open" && !myVotes[c.id] && (c.is_demo || !isMine(c)) && (
          <>
            <div className="vote">
              <button aria-pressed={pending[c.id] === "approve"} className={`approve${pending[c.id] === "approve" ? " picked-approve" : ""}`}
                onClick={() => setPending((p) => ({ ...p, [c.id]: "approve" }))}><Maru /> APPROVE</button>
              <button aria-pressed={pending[c.id] === "reject"} className={`reject${pending[c.id] === "reject" ? " picked-reject" : ""}`}
                onClick={() => setPending((p) => ({ ...p, [c.id]: "reject" }))}><Batsu /> REJECT</button>
            </div>
            {pending[c.id] && (
              <div className="reason">
                <input maxLength={240} placeholder="Why?"
                  value={reasonDraft[c.id] ?? ""}
                  onChange={(e) => setReasonDraft((p) => ({ ...p, [c.id]: e.target.value }))}
                  onKeyDown={(e) => e.key === "Enter" && void castVote(c)} />
                <button onClick={() => void castVote(c)} aria-label="Cast vote"><ScalesIcon /></button>
              </div>
            )}
          </>
        )}
        {myVotes[c.id] && <p className="small" style={{ marginTop: 10 }}>
          You: {myVotes[c.id] === "approve" ? <Maru size={15} /> : <Batsu size={15} />}</p>}

        <div className="actions">
          <button onClick={() => setOpen((p) => {
            const n = new Set(p); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n;
          })} aria-label="Comments"><CommentIcon /> {caseVotes.length + caseComments.length || ""}</button>
          <button className={follows.has(c.id) ? "on" : ""}
            onClick={() => void toggleFollow(c)} aria-label="Follow"><BellIcon off={!follows.has(c.id)} /></button>
          <button className="share" aria-label="Share to Instagram Story" onClick={() => void import("@/lib/share-card").then((m) => m.shareCase(c, "story"))}><CameraIcon /> Share · Story</button>
          <button className="share" aria-label="Share to Threads" onClick={() => void import("@/lib/share-card").then((m) => m.shareCase(c, "threads"))}><ThreadIcon /> Share · Threads</button>
          <button title="Report" onClick={() => void report("case", c.id, c.is_demo)} aria-label="Report"><FlagIcon /></button>
          {!isMine(c) && !c.is_demo &&
            <button title="Block author" onClick={() => void block(c.author_id)} aria-label="Block author"><BlockIcon /></button>}
          {!c.is_demo && uid && c.user_id === uid &&
            <button title="Delete my case" onClick={() => void deleteCase(c)} aria-label="Delete my case"><TrashIcon /></button>}
        </div>

        {isOpen && (
          <>
            <div className="reasons">
              {caseVotes.slice(0, 20).map((v) => (
                <div className="reason-row" key={v.id}>
                  <span>{v.verdict === "approve" ? <Maru size={16} /> : <Batsu size={16} />}</span>
                  <span className="txt">
                    {judgeName(v) && <strong><Hanko char="裁" size={15} /> {judgeName(v)} </strong>}
                    {v.reason}
                    {v.is_demo && <span className="chip demo" style={{ marginLeft: 8 }}>例</span>}
                  </span>
                  <button className={`like${v.liked_by_me ? " on" : ""}`}
                    onClick={() => void likeReason(v)} aria-label="Like"><HeartIcon on={v.liked_by_me} /> {v.likes || ""}</button>
                  <button className="reply" title="Report"
                    onClick={() => void report("vote", v.id, v.is_demo)} aria-label="Report"><FlagIcon /></button>
                </div>
              ))}
              {caseVotes.length === 0 && <p className="small"><Hanko char="票" size={15} color="#2e4460" /> Be first.</p>}
            </div>
            <div className="comments">
              {renderComments(c, caseComments)}
              <div className="reason">
                <input maxLength={500}
                  placeholder={replyTo[c.id] ? "Reply…" : "Comment…"}
                  value={commentDraft[c.id] ?? ""}
                  onChange={(e) => setCommentDraft((p) => ({ ...p, [c.id]: e.target.value }))}
                  onKeyDown={(e) => e.key === "Enter" && void addComment(c)} />
                <button onClick={() => void addComment(c)} aria-label="Send comment"><SendIcon /></button>
              </div>
            </div>
          </>
        )}
      </article>
    );
  }

  const realCases = cases.filter((c) => !c.is_demo);
  const realVotes = Object.values(votes).flat().filter((v) => !v.is_demo).length;
  const myCases = cases.filter(isMine);
  const myVerdicts = myCases.filter((c) => verdictOf(c) !== "open");

  return (
    <div className="wrap"><a className="skip" href="#cases">Skip to cases</a>
      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
      <header>
        <div className="vtext" aria-hidden="true">支出裁判</div>
        <div className="enso"><div className="logo"><Hanko char="裁" size={44} /></div></div>
        <h1>SPEND COURT</h1>
        <div className="rule" aria-hidden="true" />
        <p>Before you buy it, let strangers judge it.</p>
        <div className="hero-cta">
          <button className="hero-primary" onClick={() => setTab("ask")}><Hanko char="問" size={20} /> FILE A CASE</button>
          <a className="hero-secondary" href="#cases"><Maru size={18} /> Vote now</a>
        </div>
        <p className="honest">
          Free · No account to vote · Verdict in 6h · Ties go to your wallet<br />
          {realCases.length > 0
            ? <>{realCases.length} real {realCases.length === 1 ? "case" : "cases"} · {realVotes} real votes · 例 examples labelled</>
            : <>New court — be the first real case · 例 examples labelled</>}
        </p>
        {!live && <span className="mode">DEMO MODE — connect Supabase to go live</span>}
        {live && (
          <div style={{ marginTop: 10 }}>
            <button className="account-chip" onClick={() => setTab("mine")}>
              {user ? <><Hanko char="裁" size={16} /> {profile?.judge_name ?? "Judge"} · {myCases.length}</>
                    : <><Hanko char="私" size={16} color="#2e4460" /> Sign in · save your cases</>}
            </button>
          </div>
        )}
      </header>

      {tab === "mine" && (
        <AccountCard live={live} user={user} guest={!!sessionUser && !user} profile={profile} say={say}
          stats={{ cases: myCases.length, votes: Object.keys(myVotes).length,
                   following: follows.size, verdicts: myVerdicts.length }}
          onProfile={setProfile} />
      )}

      <main id="cases">
      {(tab === "vote" || tab === "mine") && (
        <>
          {tab === "mine" && (
            <div className="pills mine-pills">
              <button className={mineView === "cases" ? "on" : ""}
                onClick={() => setMineView("cases")}><Hanko char="案" size={16} color="#2e4460" /> {myCases.length}</button>
              <button className={mineView === "votes" ? "on" : ""}
                onClick={() => setMineView("votes")}><Hanko char="票" size={16} color="#2e4460" /> {Object.keys(myVotes).length}</button>
              <button className={mineView === "following" ? "on" : ""}
                onClick={() => setMineView("following")}><BellIcon /> {follows.size}</button>
              <button className={mineView === "verdicts" ? "on" : ""}
                onClick={() => setMineView("verdicts")}><ScalesIcon size={16} /> {myVerdicts.length}</button>
            </div>
          )}
          <input className="search" type="search" aria-label="Search cases" placeholder="Search cases…" value={query}
            onChange={(e) => setQuery(e.target.value)} />
          {visible.length === 0
            ? <div className="empty"><ScalesIcon size={36} /><p>{tab === "mine"
                ? mineView === "cases" ? "File your first case"
                : mineView === "votes" ? "Vote on a case first"
                : mineView === "following" ? "Follow a case to track it"
                : "No verdicts yet — 6h per case"
                : "No cases yet."}</p></div>
            : visible.map(caseCard)}
        </>
      )}

      {tab === "ask" && <AskForm actor={actor} userId={uid} live={live} say={say}
        signedIn={!!user}
        onDone={async () => { await load(me, uid); setMineView("cases"); setTab("mine"); }} />}

      {tab === "feed" && (
        <div className="card">
          {activity.length === 0 && <div className="empty"><Hanko char="流" size={36} color="#2e4460" /><p>Quiet… for now.</p></div>}
          {activity.map((a, i) => {
            const c = cases.find((x) => x.id === a.case_id);
            const icon = a.kind === "vote"
              ? (a.detail === "approve" ? <Maru size={22} /> : <Batsu size={22} />)
              : a.kind === "comment" ? <CommentIcon size={24} />
              : a.kind === "verdict" ? (a.detail === "approved" ? <Hanko char="承" size={24} color="#2e4460" /> : <Hanko char="否" size={24} />)
              : <ScalesIcon size={24} />;
            return (
              <div className="feed-row" key={`${a.case_id}-${a.created_at}-${i}`}>
                <span className="icon">{icon}</span>
                <span className="grow">
                  <strong>{c?.item ?? a.detail}</strong>
                  {a.is_demo && <span className="chip demo" style={{ marginLeft: 8 }}>例</span>}
                  <div className="small">{a.kind === "verdict" ? a.detail.toUpperCase() : a.detail}</div>
                </span>
                <span className="small">{new Date(a.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
            );
          })}
        </div>
      )}

      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "Spend Court",
              url: "https://spend-court-2zc.pages.dev",
              inLanguage: "en",
            },
            {
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: "Spend Court",
              url: "https://spend-court-2zc.pages.dev",
              applicationCategory: "FinanceApplication",
              operatingSystem: "Web",
              description:
                "File a spending case and strangers vote ○ APPROVE or × REJECT with reasons. Verdict in 6 hours; ties go to your wallet.",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            },
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: [
                {
                  "@type": "Question",
                  name: "How does Spend Court work?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "File a case with the item, price, your plea, and a cheaper alternative. Strangers vote ○ APPROVE or × REJECT and must give a reason. The verdict arrives in 6 hours; ties go to your wallet.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Is Spend Court free?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Yes. Voting and filing cases are free, no account is needed to vote, and the site uses essential cookies only with no tracking.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Are the cases on Spend Court real?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Seeded example cases are clearly labelled 例. Real cases filed by users are unlabelled and voted on live.",
                  },
                },
              ],
            },
          ]).replace(/</g, "\\u003c"),
        }}
      />
      <footer className="foot">
        Essential cookies only · Cookieless analytics ·{" "}
        <a href="/privacy">Privacy</a> · <a href="/guides">Guides</a>
        <span className="foot-guides">
          <a href="/guides/should-i-buy-it">Should I buy it?</a> ·{" "}
          <a href="/guides/how-to-stop-impulse-buying">Stop impulse buying</a> ·{" "}
          <a href="/guides/cooling-off-period-rule">Cooling-off rule</a> ·{" "}
          <a href="/guides/no-buy-challenge-30-days">No-buy challenge</a> ·{" "}
          <a href="/guides/travel-spending-decisions">Travel spending</a> ·{" "}
          <a href="/guides/strangers-vs-friends-advice">Strangers vs friends</a> ·{" "}
          <a href="/guides/lounge-pass-worth-it">Lounge pass worth it?</a> ·{" "}
          <a href="/guides/first-class-worth-it">First class worth it?</a> ·{" "}
          <a href="/guides/72-hour-rule">72 hour rule</a> ·{" "}
          <a href="/guides/buy-now-pay-later">Buy now pay later</a> ·{" "}
          <a href="/guides/subscription-audit">Subscription audit</a> ·{" "}
          <a href="/guides/upgrade-phone">Upgrade your phone?</a> ·{" "}
          <a href="/guides/expensive-headphones">Expensive headphones?</a> ·{" "}
          <a href="/guides/stop-buying-clothes">Stop buying clothes</a> ·{" "}
          <a href="/guides/24-hour-rule-shopping">24 hour rule</a> ·{" "}
          <a href="/guides/no-spend-weekend">No spend weekend</a> ·{" "}
          <a href="/guides/travel-souvenir-budget">Souvenir budget</a> ·{" "}
          <a href="/guides/travel-camera-worth-it">Travel camera worth it?</a> ·{" "}
          <a href="/guides/impulse-buying-at-night">Impulse buying at night</a> ·{" "}
          <a href="/guides/minimalism-spending">Minimalism spending</a>
        </span>
      </footer>

      <nav className="tabs" aria-label="Main">
        <button aria-current={tab === "vote" ? "page" : undefined} className={tab === "vote" ? "on" : ""} onClick={() => setTab("vote")}><Hanko char="票" size={22} color="#2e4460" /><span>VOTE</span></button>
        <button aria-current={tab === "ask" ? "page" : undefined} className={tab === "ask" ? "on" : ""} onClick={() => setTab("ask")}><Hanko char="問" size={22} /><span>ASK</span></button>
        <button aria-current={tab === "feed" ? "page" : undefined} className={tab === "feed" ? "on" : ""} onClick={() => setTab("feed")}><Hanko char="流" size={22} color="#2e4460" /><span>FEED</span></button>
        <button aria-current={tab === "mine" ? "page" : undefined} className={tab === "mine" ? "on" : ""} onClick={() => setTab("mine")}><Hanko char="私" size={22} /><span>MINE</span></button>
      </nav>
    </div>
  );
}

function AskForm({ actor, userId, live, signedIn, say, onDone }: {
  actor: string; userId: string | null; live: boolean; signedIn: boolean;
  say: (m: string) => void; onDone: () => Promise<void>;
}) {
  const [item, setItem] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [plea, setPlea] = useState("");
  const [alternative, setAlternative] = useState("");
  const [urgency, setUrgency] = useState<Urgency>("soon");
  const [busy, setBusy] = useState(false);

  async function submit() {
    const p = Math.round(Number(price) * 100) / 100;
    if (item.trim().length < 2) return say("What?");
    if (!Number.isFinite(p) || p <= 0 || p > 1_000_000) return say("Price?");
    if (plea.trim().length < 2) return say("Why?");
    setBusy(true);
    const db = supabase();
    if (db) {
      const { error } = await db.from("cases").insert({
        item: item.trim(), price: p, currency, plea: plea.trim(),
        alternative: alternative.trim() || null, urgency, author_id: actor, user_id: userId,
      });
      setBusy(false);
      if (error) return say(error.message.includes("rate_limited") ? "Slow down" : "Try again");
      say("Case filed — 6h");
      await onDone();
    } else {
      setBusy(false);
      say("Demo mode — connect Supabase to file for real");
    }
  }

  return (
    <div className="card">
      <div className="field">
        <label><Hanko char="品" size={16} /> <span>ITEM</span></label>
        <input maxLength={80} placeholder="Espresso machine" value={item}
          onChange={(e) => setItem(e.target.value)} />
      </div>
      <div className="field">
        <label><Hanko char="値" size={16} /> <span>PRICE</span></label>
        <div className="pills" style={{ marginBottom: 8 }}>
          {(["USD", "GBP", "EUR"] as Currency[]).map((c) => (
            <button key={c} className={currency === c ? "on" : ""}
              onClick={() => setCurrency(c)}>{c === "USD" ? "$" : c === "GBP" ? "£" : "€"}</button>
          ))}
        </div>
        <input inputMode="decimal" placeholder="420" value={price}
          onChange={(e) => setPrice(e.target.value)} />
      </div>
      <div className="field">
        <label><Hanko char="故" size={16} /> <span>WHY?</span></label>
        <textarea maxLength={240} rows={2} placeholder="I deserve it" value={plea}
          onChange={(e) => setPlea(e.target.value)} />
      </div>
      <div className="field">
        <label><Hanko char="換" size={16} color="#2e4460" /> <span>CHEAPER?</span></label>
        <input maxLength={160} placeholder="French press $25" value={alternative}
          onChange={(e) => setAlternative(e.target.value)} />
      </div>
      <div className="field">
        <label><Hanko char="時" size={16} /> <span>WHEN?</span></label>
        <div className="pills">
          {(["now", "soon", "later"] as Urgency[]).map((u) => (
            <button key={u} className={urgency === u ? "on" : ""}
              onClick={() => setUrgency(u)} aria-label={u}><Hanko char={URGENCY_KANJI[u]} size={20} /></button>
          ))}
        </div>
      </div>
      <button className="primary" disabled={busy} onClick={() => void submit()}>
        <ScalesIcon /> FILE CASE · 6h
      </button>
      {!live && <p className="small" style={{ marginTop: 10, textAlign: "center" }}>
        DEMO MODE — connect Supabase to go live</p>}
      {live && !signedIn && <p className="small" style={{ marginTop: 10, textAlign: "center" }}>
        No account needed — sign in later and this case is saved to you</p>}
      {live && signedIn && <p className="small" style={{ marginTop: 10, textAlign: "center" }}>
        Saved to your account</p>}
    </div>
  );
}

function AccountCard({ live, user, guest, profile, stats, say, onProfile }: {
  live: boolean;
  user: User | null;
  guest: boolean;
  profile: ProfileRow | null;
  stats: { cases: number; votes: number; following: number; verdicts: number };
  say: (m: string) => void;
  onProfile: (p: ProfileRow) => void;
}) {
  const [email, setEmail] = useState("");
  const [judge, setJudge] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => { if (profile) setJudge(profile.judge_name); }, [profile]);

  if (!live)
    return (
      <div className="card account">
        <div className="item"><Hanko char="私" size={20} color="#2e4460" /> Account</div>
        <p className="small" style={{ marginTop: 6 }}>
          DEMO MODE — connect Supabase to enable accounts and saved cases.</p>
      </div>
    );

  async function signIn() {
    const e = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return say("Email?");
    const db = supabase();
    if (!db) return;
    setBusy(true);
    const judgeName = judge.trim().slice(0, 24);
    if (guest) {
      // Convert this guest session into a permanent account: same uid, so
      // cases/votes/follows filed as a guest stay yours. Confirmation link
      // goes to the new email; nothing is claimed by id.
      const { error } = await db.auth.updateUser(
        { email: e, data: judgeName ? { judge_name: judgeName } : undefined },
        { emailRedirectTo: window.location.origin },
      );
      if (!error) {
        setBusy(false);
        setSent(true);
        return say("Confirm link sent");
      }
      if (!/already|exists|registered/i.test(error.message)) {
        setBusy(false);
        return say(error.message.toLowerCase().includes("rate")
          ? "Too many links — wait a bit" : "Try again");
      }
      // Email already has an account: fall through to a sign-in link.
      // Guest rows stay public but do not move into that account.
    }
    const { error } = await db.auth.signInWithOtp({
      email: e,
      options: {
        shouldCreateUser: true, // first magic link = account created
        emailRedirectTo: window.location.origin,
        data: judgeName ? { judge_name: judgeName } : undefined,
      },
    });
    setBusy(false);
    if (error) return say(error.message.toLowerCase().includes("rate")
      ? "Too many links — wait a bit" : "Try again");
    setSent(true);
    say("Magic link sent");
  }

  async function saveJudge() {
    const name = judge.trim().slice(0, 24);
    if (name.length < 2 || !user) return say("Name 2+ chars");
    const db = supabase();
    if (!db) return;
    setBusy(true);
    const { data, error } = await db.from("profiles")
      .upsert({ id: user.id, judge_name: name })
      .select("id,judge_name,created_at,updated_at").single();
    setBusy(false);
    if (error) return say("Try again");
    onProfile(data as ProfileRow);
    setEditing(false);
    say("Saved");
  }

  async function signOut() {
    const db = supabase();
    if (db) {
      await db.auth.signOut();
      await ensureGuestSession(db); // back to guest mode, new uid
    }
    say("Signed out — cases stay saved");
  }

  if (!user)
    return (
      <div className="card account">
        <div className="item"><Hanko char="私" size={20} color="#2e4460" /> Save your cases</div>
        <p className="small" style={{ marginTop: 6 }}>
          Cases, votes &amp; verdicts on every device. No password — magic link.
          Guest cases on this device stay yours when you add your email.</p>
        {sent ? (
          <p className="plea">Check <strong>{email.trim()}</strong> — tap the link, you&apos;re in.</p>
        ) : (
          <>
            <div className="field">
              <label><Hanko char="便" size={16} /> <span>EMAIL</span></label>
              <input type="email" autoComplete="email" placeholder="you@email.com"
                value={email} onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void signIn()} />
            </div>
            <div className="field">
              <label><Hanko char="裁" size={16} /> <span>JUDGE NAME (OPTIONAL)</span></label>
              <input maxLength={24} placeholder="Judge Waffles" value={judge}
                onChange={(e) => setJudge(e.target.value)} />
            </div>
            <button className="primary" disabled={busy} onClick={() => void signIn()}>
              SEND MAGIC LINK
            </button>
          </>
        )}
      </div>
    );

  return (
    <div className="card account">
      <div className="row">
        <div className="item grow"><Hanko char="裁" size={20} /> {profile?.judge_name ?? "Judge"}</div>
        <button className="account-chip" onClick={() => void signOut()}>Sign out</button>
      </div>
      <p className="small" style={{ marginTop: 4 }}>{user.email} · saved to your account</p>
      <div className="meta">
        <span className="chip"><Hanko char="案" size={15} color="#2e4460" /> {stats.cases} cases</span>
        <span className="chip"><Hanko char="票" size={15} color="#2e4460" /> {stats.votes} votes</span>
        <span className="chip"><BellIcon /> {stats.following} following</span>
        <span className="chip"><ScalesIcon size={15} /> {stats.verdicts} verdicts</span>
      </div>
      {editing ? (
        <div className="reason">
          <input maxLength={24} placeholder="Judge name" value={judge}
            onChange={(e) => setJudge(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void saveJudge()} />
          <button disabled={busy} onClick={() => void saveJudge()} aria-label="Save"><Hanko char="存" size={18} /></button>
        </div>
      ) : (
        <div className="actions">
          <button onClick={() => setEditing(true)}><Hanko char="編" size={16} /> Judge name</button>
        </div>
      )}
    </div>
  );
}
