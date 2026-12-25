"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { DEMO_CASES } from "@/lib/demo-data";
import { anonId, supabase } from "@/lib/supabase";
import { shareCase } from "@/lib/share-card";
import {
  money, timeLeft, verdictOf,
  type ActivityRow, type CaseRow, type CommentRow, type Currency,
  type ProfileRow, type Urgency, type Verdict, type VoteRow,
} from "@/lib/types";

type Tab = "vote" | "ask" | "feed" | "mine";
type MineView = "cases" | "votes" | "following" | "verdicts";

const URGENCY_ICON: Record<Urgency, string> = { now: "🔥", soon: "⏳", later: "🐢" };

/** Japanese minimal fukidashi (吹き出し) — thin stroke, soft oval, two dots. */
function CommentIcon({ size = 18 }: { size?: number }) {
  return (
    <svg className="comment-icon" width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 3.6c4.9 0 8.8 3 8.8 6.9s-3.9 6.9-8.8 6.9c-1.2 0-2.3-.2-3.3-.5L4.2 19.4l1-3.5C3.9 14.6 3.2 12.6 3.2 10.5c0-3.9 3.9-6.9 8.8-6.9Z" />
      <circle cx="9.4" cy="10.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="14.6" cy="10.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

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
  const [me, setMe] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [mineView, setMineView] = useState<MineView>("cases");
  const userIdRef = useRef<string | null>(null);
  const uid = user?.id ?? null;
  const actor = uid ?? me; // signed-in rows use account id, else anonymous id

  const say = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 2600); };

  const load = useCallback(async (myId: string, uidArg: string | null = null) => {
    const db = supabase();
    if (!db) {
      setCases(demoCases());
      setActivity(DEMO_CASES.slice(0, 12).map((d) => ({
        kind: "case", case_id: d.id, actor_id: "demo", detail: d.item,
        is_demo: true, created_at: new Date().toISOString(),
      })));
      return;
    }
    setLive(true);
    const mineOr = (col: string) =>
      uidArg ? `${col}.eq.${myId},${col}.eq.${uidArg},user_id.eq.${uidArg}` : `${col}.eq.${myId}`;
    const [{ data: caseRows }, { data: voteRows }, { data: commentRows },
           { data: followRows }, { data: actRows }, { data: blockRows },
           { data: profileRows }] =
      await Promise.all([
        db.from("cases").select("*").order("created_at", { ascending: false }).limit(100),
        db.from("votes").select("*").order("created_at", { ascending: false }).limit(1000),
        db.from("comments").select("*").order("created_at", { ascending: true }).limit(1000),
        db.from("case_follows").select("case_id").or(mineOr("follower_id")),
        db.from("activity").select("*").order("created_at", { ascending: false }).limit(50),
        db.from("blocks").select("blocked_id").or(mineOr("blocker_id")),
        db.from("profiles").select("*").limit(1000),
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
        .select("vote_id,liker_id,user_id").in("vote_id", voteIds);
      const likeMap = new Map<string, { n: number; me: boolean }>();
      for (const l of likes ?? []) {
        const e = likeMap.get(l.vote_id) ?? { n: 0, me: false };
        e.n++; if (l.liker_id === myId || l.liker_id === uidArg || (uidArg && l.user_id === uidArg)) e.me = true;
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
        .select("comment_id,liker_id,user_id").in("comment_id", commentIds);
      for (const l of cl ?? []) {
        const c = commentMap.get(l.comment_id);
        if (c) { c.likes++; if (l.liker_id === myId || l.liker_id === uidArg || (uidArg && l.user_id === uidArg)) c.liked_by_me = true; }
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
    const id = anonId();
    setMe(id);
    void load(id);
    const db = supabase();
    if (!db) return;

    // Account session (magic link). On sign-in: claim anonymous rows into
    // the account once, load/create the judge profile, reload as account.
    let cancelled = false;
    async function handleUser(u: User | null) {
      if (cancelled) return;
      setUser(u);
      userIdRef.current = u?.id ?? null;
      if (!u) { setProfile(null); void load(id, null); return; }
      const claimKey = `spendcourt_claimed_${u.id}_${id}`;
      if (!localStorage.getItem(claimKey)) {
        const { data, error } = await db!.rpc("claim_anonymous", { p_anon_id: id });
        if (!error) {
          localStorage.setItem(claimKey, "1");
          const n = (data?.cases ?? 0) + (data?.votes ?? 0) + (data?.follows ?? 0);
          if (n > 0) say("📁 Saved to your account");
        }
      }
      const { data: prof } = await db!.from("profiles").select("*").eq("id", u.id).maybeSingle();
      if (prof) setProfile(prof as ProfileRow);
      else {
        const judge = (u.user_metadata?.judge_name as string | undefined)?.trim()
          || `Judge ${u.id.slice(0, 4).toUpperCase()}`;
        const { data: created } = await db!.from("profiles")
          .upsert({ id: u.id, judge_name: judge }).select("*").single();
        if (created) setProfile(created as ProfileRow);
      }
      void load(id, u.id);
    }
    void db.auth.getSession().then(({ data }) => void handleUser(data.session?.user ?? null));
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
    if (!verdict) return say("👍 or 👎 first");
    if (reason.length < 2) return say("✍️ Why?");
    const db = supabase();
    if (db && !c.is_demo) {
      const { error } = await db.from("votes").insert({
        case_id: c.id, voter_id: actor, user_id: uid, verdict, reason,
      });
      if (error) return say(error.message.includes("rate_limited") ? "🐢 Slow down" : "⚠️ Try again");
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
    say(verdict === "approve" ? "👍 Counted" : "👎 Counted");
  }

  async function likeReason(v: VoteRow) {
    const db = supabase();
    if (db) {
      if (v.liked_by_me) {
        const q = db.from("reason_likes").delete().eq("vote_id", v.id);
        await (uid ? q.or(`liker_id.eq.${me},liker_id.eq.${uid},user_id.eq.${uid}`)
                   : q.eq("liker_id", me));
      } else await db.from("reason_likes").insert({ vote_id: v.id, liker_id: actor, user_id: uid });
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
      if (error) return say(error.message.includes("rate_limited") ? "🐢 Slow down" : "⚠️ Try again");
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
    if (db) {
      if (cm.liked_by_me) {
        const q = db.from("comment_likes").delete().eq("comment_id", cm.id);
        await (uid ? q.or(`liker_id.eq.${me},liker_id.eq.${uid},user_id.eq.${uid}`)
                   : q.eq("liker_id", me));
      } else await db.from("comment_likes").insert({ comment_id: cm.id, liker_id: actor, user_id: uid });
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
    if (db) {
      if (on) {
        const q = db.from("case_follows").delete().eq("case_id", c.id);
        await (uid ? q.or(`follower_id.eq.${me},follower_id.eq.${uid},user_id.eq.${uid}`)
                   : q.eq("follower_id", me));
      } else await db.from("case_follows").insert({ case_id: c.id, follower_id: actor, user_id: uid });
    }
    setFollows((prev) => {
      const next = new Set(prev);
      if (on) next.delete(c.id); else next.add(c.id);
      return next;
    });
    say(on ? "🔕 Unfollowed" : "🔔 Following — verdict in Mine");
  }

  async function report(targetType: "case" | "vote" | "comment", targetId: string) {
    const db = supabase();
    if (db) await db.from("reports").insert({
      reporter_id: actor, user_id: uid, target_type: targetType, target_id: targetId,
    });
    say("🚩 Reported. Thanks.");
  }

  async function block(authorId: string) {
    const db = supabase();
    if (db) await db.from("blocks").insert({ blocker_id: actor, user_id: uid, blocked_id: authorId });
    setBlocked((prev) => new Set(prev).add(authorId));
    say("🚫 Blocked");
  }

  async function deleteCase(c: CaseRow) {
    const db = supabase();
    if (!db || !uid) return say("👤 Sign in to delete your case");
    if (!window.confirm(`🗑️ Delete “${c.item}”?`)) return;
    const { error } = await db.from("cases").delete().eq("id", c.id);
    if (error) return say("⚠️ Try again");
    say("🗑️ Deleted");
    await load(me, uid);
  }

  const judgeName = (row: { user_id?: string | null }) =>
    row.user_id ? profiles[row.user_id] : undefined;

  function renderComments(c: CaseRow, rows: CommentRow[], depth = 0): React.ReactNode {
    return rows.filter((r) => !blocked.has(r.author_id)).map((cm) => (
      <div key={cm.id} className={depth ? "replies" : undefined}>
        <div className="comment">
          <span aria-label="Comments">{cm.is_demo ? "🤖" : <CommentIcon />}</span>
          <span className="txt">
            {judgeName(cm) && <strong>👨‍⚖️ {judgeName(cm)} </strong>}
            {cm.body}
            {cm.is_demo && <span className="chip demo" style={{ marginLeft: 8 }}>DEMO</span>}
          </span>
          <button className={`like${cm.liked_by_me ? " on" : ""}`}
            onClick={() => void likeComment(c, cm)}>❤️ {cm.likes || ""}</button>
          <button className="reply" onClick={() => {
            setReplyTo((p) => ({ ...p, [c.id]: cm.id }));
            setOpen((p) => new Set(p).add(c.id));
          }}>↩️</button>
          <button className="reply" title="Report"
            onClick={() => void report("comment", cm.id)}>🚩</button>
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
        {c.alternative && <p className="alt">🔁 {c.alternative}</p>}
        <div className="meta">
          {c.is_demo && <span className="chip demo">DEMO</span>}
          {judgeName(c) && <span className="chip">👨‍⚖️ {judgeName(c)}</span>}
          {isMine(c) && !c.is_demo && <span className="chip">📁 Yours</span>}
          <span className="chip">{URGENCY_ICON[c.urgency]}</span>
          <span className="chip">{timeLeft(c.closes_at)}</span>
          <span className="chip">🗳️ {total}</span>
        </div>
        {verdict !== "open" && (
          <div className="stamp-row">
            <span className={`stamp ${verdict}`}>
              {verdict === "approved" ? "承認 APPROVED" : "否決 REJECTED"}
            </span>
          </div>
        )}

        <div className="bar"><div style={{ width: `${pct}%` }} /></div>
        <div className="pcts"><span className="a">👍 {pct}%</span><span className="r">{100 - pct}% 👎</span></div>

        {verdict === "open" && !myVotes[c.id] && (
          <>
            <div className="vote">
              <button className={`approve${pending[c.id] === "approve" ? " picked-approve" : ""}`}
                onClick={() => setPending((p) => ({ ...p, [c.id]: "approve" }))}>👍 APPROVE</button>
              <button className={`reject${pending[c.id] === "reject" ? " picked-reject" : ""}`}
                onClick={() => setPending((p) => ({ ...p, [c.id]: "reject" }))}>👎 REJECT</button>
            </div>
            {pending[c.id] && (
              <div className="reason">
                <input maxLength={240} placeholder="✍️ Why?"
                  value={reasonDraft[c.id] ?? ""}
                  onChange={(e) => setReasonDraft((p) => ({ ...p, [c.id]: e.target.value }))}
                  onKeyDown={(e) => e.key === "Enter" && void castVote(c)} />
                <button onClick={() => void castVote(c)}>⚖️</button>
              </div>
            )}
          </>
        )}
        {myVotes[c.id] && <p className="small" style={{ marginTop: 10 }}>
          You: {myVotes[c.id] === "approve" ? "👍" : "👎"}</p>}

        <div className="actions">
          <button onClick={() => setOpen((p) => {
            const n = new Set(p); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n;
          })} aria-label="Comments"><CommentIcon /> {caseVotes.length + caseComments.length || ""}</button>
          <button className={follows.has(c.id) ? "on" : ""}
            onClick={() => void toggleFollow(c)}>{follows.has(c.id) ? "🔔" : "🔕"}</button>
          <button onClick={() => void shareCase(c, "story")}>📸 Story</button>
          <button onClick={() => void shareCase(c, "threads")}>🧵 Threads</button>
          <button title="Report" onClick={() => void report("case", c.id)}>🚩</button>
          {!isMine(c) && !c.is_demo &&
            <button title="Block author" onClick={() => void block(c.author_id)}>🚫</button>}
          {isMine(c) && !c.is_demo && uid &&
            <button title="Delete my case" onClick={() => void deleteCase(c)}>🗑️</button>}
        </div>

        {isOpen && (
          <>
            <div className="reasons">
              {caseVotes.slice(0, 20).map((v) => (
                <div className="reason-row" key={v.id}>
                  <span>{v.verdict === "approve" ? "👍" : "👎"}</span>
                  <span className="txt">
                    {judgeName(v) && <strong>👨‍⚖️ {judgeName(v)} </strong>}
                    {v.reason}
                    {v.is_demo && <span className="chip demo" style={{ marginLeft: 8 }}>DEMO</span>}
                  </span>
                  <button className={`like${v.liked_by_me ? " on" : ""}`}
                    onClick={() => void likeReason(v)}>❤️ {v.likes || ""}</button>
                  <button className="reply" title="Report"
                    onClick={() => void report("vote", v.id)}>🚩</button>
                </div>
              ))}
              {caseVotes.length === 0 && <p className="small">🗳️ Be first.</p>}
            </div>
            <div className="comments">
              {renderComments(c, caseComments)}
              <div className="reason">
                <input maxLength={500}
                  placeholder={replyTo[c.id] ? "↩️ Reply…" : "Comment…"}
                  value={commentDraft[c.id] ?? ""}
                  onChange={(e) => setCommentDraft((p) => ({ ...p, [c.id]: e.target.value }))}
                  onKeyDown={(e) => e.key === "Enter" && void addComment(c)} />
                <button onClick={() => void addComment(c)}>➤</button>
              </div>
            </div>
          </>
        )}
      </article>
    );
  }

  const myCases = cases.filter(isMine);
  const myVerdicts = myCases.filter((c) => verdictOf(c) !== "open");

  return (
    <div className="wrap">
      {toast && <div className="toast">{toast}</div>}
      <header>
        <div className="vtext" aria-hidden="true">支出裁判</div>
        <div className="enso"><div className="logo">⚖️</div></div>
        <h1>SPEND COURT</h1>
        <div className="rule" aria-hidden="true" />
        <p>Strangers vote on your purchases.</p>
        {!live && <span className="mode">DEMO MODE — connect Supabase to go live</span>}
        {live && (
          <div style={{ marginTop: 10 }}>
            <button className="account-chip" onClick={() => setTab("mine")}>
              {user ? `👨‍⚖️ ${profile?.judge_name ?? "Judge"} · 📁 ${myCases.length}`
                    : "👤 Sign in · save your cases"}
            </button>
          </div>
        )}
      </header>

      {tab === "mine" && (
        <AccountCard live={live} user={user} profile={profile} say={say}
          stats={{ cases: myCases.length, votes: Object.keys(myVotes).length,
                   following: follows.size, verdicts: myVerdicts.length }}
          onProfile={setProfile} />
      )}

      {(tab === "vote" || tab === "mine") && (
        <>
          {tab === "mine" && (
            <div className="pills mine-pills">
              <button className={mineView === "cases" ? "on" : ""}
                onClick={() => setMineView("cases")}>📁 {myCases.length}</button>
              <button className={mineView === "votes" ? "on" : ""}
                onClick={() => setMineView("votes")}>🗳️ {Object.keys(myVotes).length}</button>
              <button className={mineView === "following" ? "on" : ""}
                onClick={() => setMineView("following")}>🔔 {follows.size}</button>
              <button className={mineView === "verdicts" ? "on" : ""}
                onClick={() => setMineView("verdicts")}>⚖️ {myVerdicts.length}</button>
            </div>
          )}
          <input className="search" placeholder="🔍 Search…" value={query}
            onChange={(e) => setQuery(e.target.value)} />
          {visible.length === 0
            ? <div className="empty">⚖️<p>{tab === "mine"
                ? mineView === "cases" ? "➕ File your first case"
                : mineView === "votes" ? "🗳️ Vote on a case first"
                : mineView === "following" ? "🔕 Follow a case to track it"
                : "⏳ No verdicts yet — 6h per case"
                : "No cases yet."}</p></div>
            : visible.map(caseCard)}
        </>
      )}

      {tab === "ask" && <AskForm actor={actor} userId={uid} live={live} say={say}
        signedIn={!!user}
        onDone={async () => { await load(me, uid); setMineView("cases"); setTab("mine"); }} />}

      {tab === "feed" && (
        <div className="card">
          {activity.length === 0 && <div className="empty">📡<p>Quiet… for now.</p></div>}
          {activity.map((a, i) => {
            const c = cases.find((x) => x.id === a.case_id);
            const icon = a.kind === "vote"
              ? (a.detail === "approve" ? "👍" : "👎")
              : a.kind === "comment" ? <CommentIcon size={24} />
              : a.kind === "verdict" ? (a.detail === "approved" ? "✅" : "🚫") : "⚖️";
            return (
              <div className="feed-row" key={`${a.case_id}-${a.created_at}-${i}`}>
                <span className="icon">{icon}</span>
                <span className="grow">
                  <strong>{c?.item ?? a.detail}</strong>
                  {a.is_demo && <span className="chip demo" style={{ marginLeft: 8 }}>DEMO</span>}
                  <div className="small">{a.kind === "verdict" ? a.detail.toUpperCase() : a.detail}</div>
                </span>
                <span className="small">{new Date(a.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
            );
          })}
        </div>
      )}

      <footer className="foot">
        🍪 Essential cookies only · No tracking ·{" "}
        <a href="/privacy">Privacy</a>
      </footer>

      <nav className="tabs">
        <button className={tab === "vote" ? "on" : ""} onClick={() => setTab("vote")}>🗳️<span>VOTE</span></button>
        <button className={tab === "ask" ? "on" : ""} onClick={() => setTab("ask")}>➕<span>ASK</span></button>
        <button className={tab === "feed" ? "on" : ""} onClick={() => setTab("feed")}>📡<span>FEED</span></button>
        <button className={tab === "mine" ? "on" : ""} onClick={() => setTab("mine")}>🔔<span>MINE</span></button>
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
    const p = Number(price);
    if (item.trim().length < 2) return say("🛍️ What?");
    if (!p || p <= 0) return say("💸 Price?");
    if (plea.trim().length < 2) return say("✍️ Why?");
    setBusy(true);
    const db = supabase();
    if (db) {
      const { error } = await db.from("cases").insert({
        item: item.trim(), price: p, currency, plea: plea.trim(),
        alternative: alternative.trim() || null, urgency, author_id: actor, user_id: userId,
      });
      setBusy(false);
      if (error) return say(error.message.includes("rate_limited") ? "🐢 Slow down" : "⚠️ Try again");
      say("⚖️ Case filed — 6h");
      await onDone();
    } else {
      setBusy(false);
      say("⚖️ Demo mode — connect Supabase to file for real");
    }
  }

  return (
    <div className="card">
      <div className="field">
        <label>🛍️ <span>ITEM</span></label>
        <input maxLength={80} placeholder="Espresso machine" value={item}
          onChange={(e) => setItem(e.target.value)} />
      </div>
      <div className="field">
        <label>💸 <span>PRICE</span></label>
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
        <label>✍️ <span>WHY?</span></label>
        <textarea maxLength={240} rows={2} placeholder="I deserve it" value={plea}
          onChange={(e) => setPlea(e.target.value)} />
      </div>
      <div className="field">
        <label>🔁 <span>CHEAPER?</span></label>
        <input maxLength={160} placeholder="French press $25" value={alternative}
          onChange={(e) => setAlternative(e.target.value)} />
      </div>
      <div className="field">
        <label>⏰ <span>WHEN?</span></label>
        <div className="pills">
          {(["now", "soon", "later"] as Urgency[]).map((u) => (
            <button key={u} className={urgency === u ? "on" : ""}
              onClick={() => setUrgency(u)}>{URGENCY_ICON[u]}</button>
          ))}
        </div>
      </div>
      <button className="primary" disabled={busy} onClick={() => void submit()}>
        ⚖️ FILE CASE · 6h
      </button>
      {!live && <p className="small" style={{ marginTop: 10, textAlign: "center" }}>
        DEMO MODE — connect Supabase to go live</p>}
      {live && !signedIn && <p className="small" style={{ marginTop: 10, textAlign: "center" }}>
        👤 No account needed — sign in later and this case is saved to you</p>}
      {live && signedIn && <p className="small" style={{ marginTop: 10, textAlign: "center" }}>
        📁 Saved to your account</p>}
    </div>
  );
}

function AccountCard({ live, user, profile, stats, say, onProfile }: {
  live: boolean;
  user: User | null;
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
        <div className="item">👤 Account</div>
        <p className="small" style={{ marginTop: 6 }}>
          DEMO MODE — connect Supabase to enable accounts and saved cases.</p>
      </div>
    );

  async function signIn() {
    const e = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return say("✉️ Email?");
    const db = supabase();
    if (!db) return;
    setBusy(true);
    const { error } = await db.auth.signInWithOtp({
      email: e,
      options: {
        shouldCreateUser: true, // first magic link = account created
        emailRedirectTo: window.location.origin,
        data: judge.trim() ? { judge_name: judge.trim().slice(0, 24) } : undefined,
      },
    });
    setBusy(false);
    if (error) return say(error.message.toLowerCase().includes("rate")
      ? "🐢 Too many links — wait a bit" : "⚠️ Try again");
    setSent(true);
    say("✉️ Magic link sent");
  }

  async function saveJudge() {
    const name = judge.trim().slice(0, 24);
    if (name.length < 2 || !user) return say("👨‍⚖️ Name 2+ chars");
    const db = supabase();
    if (!db) return;
    setBusy(true);
    const { data, error } = await db.from("profiles")
      .upsert({ id: user.id, judge_name: name, updated_at: new Date().toISOString() })
      .select("*").single();
    setBusy(false);
    if (error) return say("⚠️ Try again");
    onProfile(data as ProfileRow);
    setEditing(false);
    say("👨‍⚖️ Saved");
  }

  async function signOut() {
    const db = supabase();
    if (db) await db.auth.signOut();
    say("👋 Signed out — cases stay saved");
  }

  if (!user)
    return (
      <div className="card account">
        <div className="item">👤 Save your cases</div>
        <p className="small" style={{ marginTop: 6 }}>
          📁 Cases, votes &amp; verdicts on every device. No password — magic link.
          Anything you filed anonymously here moves into your account.</p>
        {sent ? (
          <p className="plea">✉️ Check <strong>{email.trim()}</strong> — tap the link, you&apos;re in.</p>
        ) : (
          <>
            <div className="field">
              <label>✉️ <span>EMAIL</span></label>
              <input type="email" autoComplete="email" placeholder="you@email.com"
                value={email} onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void signIn()} />
            </div>
            <div className="field">
              <label>👨‍⚖️ <span>JUDGE NAME (OPTIONAL)</span></label>
              <input maxLength={24} placeholder="Judge Waffles" value={judge}
                onChange={(e) => setJudge(e.target.value)} />
            </div>
            <button className="primary" disabled={busy} onClick={() => void signIn()}>
              ✉️ SEND MAGIC LINK
            </button>
          </>
        )}
      </div>
    );

  return (
    <div className="card account">
      <div className="row">
        <div className="item grow">👨‍⚖️ {profile?.judge_name ?? "Judge"}</div>
        <button className="account-chip" onClick={() => void signOut()}>👋 Sign out</button>
      </div>
      <p className="small" style={{ marginTop: 4 }}>{user.email} · 📁 saved to your account</p>
      <div className="meta">
        <span className="chip">📁 {stats.cases} cases</span>
        <span className="chip">🗳️ {stats.votes} votes</span>
        <span className="chip">🔔 {stats.following} following</span>
        <span className="chip">⚖️ {stats.verdicts} verdicts</span>
      </div>
      {editing ? (
        <div className="reason">
          <input maxLength={24} placeholder="👨‍⚖️ Judge name" value={judge}
            onChange={(e) => setJudge(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void saveJudge()} />
          <button disabled={busy} onClick={() => void saveJudge()}>💾</button>
        </div>
      ) : (
        <div className="actions">
          <button onClick={() => setEditing(true)}>✏️ Judge name</button>
        </div>
      )}
    </div>
  );
}
