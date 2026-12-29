import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Returns null when env vars are missing -> app runs in local demo mode. */
export function supabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!client)
    client = createClient(url, key, {
      auth: {
        persistSession: true,     // stay signed in across visits
        autoRefreshToken: true,
        detectSessionInUrl: true, // magic-link redirect lands with session
      },
    });
  return client;
}

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Anonymous-first, but with a real identity: every visitor silently gets a
 * Supabase anonymous-auth session (guest uid). RLS binds every write to
 * that uid, so nobody can impersonate another visitor or claim their rows.
 * Adding an email later converts the SAME uid into a permanent account
 * (auth.updateUser), so guest cases/votes/follows stay theirs.
 *
 * Requires Authentication -> Providers -> "Anonymous sign-ins" enabled.
 * Returns null if that is off / offline: the site still reads publicly,
 * writes will fail until a session exists.
 */
export async function ensureGuestSession(db: SupabaseClient): Promise<User | null> {
  const { data } = await db.auth.getSession();
  if (data.session?.user) return data.session.user;
  const { data: anon, error } = await db.auth.signInAnonymously();
  if (error) return null;
  return anon.user ?? null;
}

/** Permanent account = session user who has added an email (not a guest). */
export function isPermanent(user: User | null): boolean {
  return !!user && !user.is_anonymous;
}

/**
 * Pre-2026-12-30 anonymous id from localStorage, read-only. It was publicly
 * readable, so it is NOT a credential any more and is never sent to the
 * server; it only lets this browser recognise its own legacy rows in the UI
 * (Mine / already-voted). Legacy rows cannot be edited, deleted or claimed.
 */
export function legacyAnonId(): string {
  return localStorage.getItem("spendcourt_anon_id") ?? "";
}
