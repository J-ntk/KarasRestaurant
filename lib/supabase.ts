import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);

let browserClient: SupabaseClient | null = null;

/** One client per browser tab. The admin session lives in localStorage. */
export function getBrowserClient(): SupabaseClient | null {
  if (!hasSupabase) return null;
  if (!browserClient) browserClient = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, storageKey: 'karas-admin' } });
  return browserClient;
}

/** Anonymous server-side client for public pages: no cookies, no session. */
export function getServerClient(): SupabaseClient | null {
  if (!hasSupabase) return null;
  return createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
