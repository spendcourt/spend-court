import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Returns null when env vars are missing -> app runs in local DEMO mode. */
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

/** Stable anonymous id per browser. Works with no account; claimed into
 *  the account on first sign-in so nothing filed anonymously is lost. */
export function anonId(): string {
  const KEY = "spendcourt_anon_id";
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}
