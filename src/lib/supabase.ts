import { createClient } from '@supabase/supabase-js';

// Bolt injects Supabase credentials at runtime. We check both the
// VITE_-prefixed names (standard for browser code) and the plain
// SUPABASE_URL / SUPABASE_ANON_KEY names the host may expose, so the
// client connects regardless of which naming convention is in effect.
const env = import.meta.env as Record<string, string | undefined>;

const supabaseUrl =
  env.VITE_SUPABASE_URL ?? env.SUPABASE_URL ?? undefined;
const supabaseAnonKey =
  env.VITE_SUPABASE_ANON_KEY ?? env.SUPABASE_ANON_KEY ?? undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// When credentials are present this is a real client; otherwise null so the
// UI can gracefully show "backend not yet configured" states instead of crashing.
export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
