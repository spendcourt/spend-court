export type Currency = "USD" | "GBP" | "EUR";
export type Urgency = "now" | "soon" | "later";
export type Verdict = "approve" | "reject";

export interface CaseRow {
  id: string;
  item: string;
  price: number;
  currency: Currency;
  plea: string;
  alternative: string | null;
  urgency: Urgency;
  author_id: string;
  user_id?: string | null;
  is_demo: boolean;
  created_at: string;
  closes_at: string;
  approve_count: number;
  reject_count: number;
}

export interface VoteRow {
  id: string;
  case_id: string;
  voter_id: string;
  user_id?: string | null;
  verdict: Verdict;
  reason: string;
  is_demo: boolean;
  created_at: string;
  likes: number;
  liked_by_me: boolean;
}

export interface CommentRow {
  id: string;
  case_id: string;
  parent_id: string | null;
  author_id: string;
  user_id?: string | null;
  body: string;
  is_demo: boolean;
  created_at: string;
  likes: number;
  liked_by_me: boolean;
  replies: CommentRow[];
}

export interface ProfileRow {
  id: string;
  judge_name: string;
  created_at: string;
  updated_at: string;
}

export interface ActivityRow {
  kind: "vote" | "comment" | "case" | "verdict";
  case_id: string;
  actor_id: string;
  detail: string;
  is_demo: boolean;
  created_at: string;
}

export const CURRENCY_SYMBOL: Record<Currency, string> = {
  USD: "$",
  GBP: "£",
  EUR: "€",
};

export function money(price: number, currency: Currency): string {
  return `${CURRENCY_SYMBOL[currency]}${Number(price).toLocaleString("en-US", {
    maximumFractionDigits: price % 1 ? 2 : 0,
  })}`;
}

export function verdictOf(c: CaseRow): "approved" | "rejected" | "open" {
  if (new Date(c.closes_at).getTime() > Date.now()) return "open";
  return c.approve_count > c.reject_count ? "approved" : "rejected"; // ties -> wallet
}

export function timeLeft(closesAt: string): string {
  const ms = new Date(closesAt).getTime() - Date.now();
  if (ms <= 0) return "⏰ closed";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `⏳ ${h}h ${m}m` : `⏳ ${m}m`;
}
