/**
 * config/supabase.ts
 *
 * Initialises and exports a singleton Supabase client used throughout the app
 * and by the PowerSync connector. Environment variables are read from
 * EXPO_PUBLIC_* so they are available in both the JS bundle and Edge Functions.
 *
 * Usage:
 *   import supabase from '@config/supabase';
 *   import { supabase } from '@config/supabase';
 *
 * @see https://supabase.com/docs/reference/javascript/initializing
 */

import { logger } from '../shared/logger';

const log = logger.child('supabase');

import { createClient } from '@supabase/supabase-js';

/**
 * The Supabase project URL.
 * Defaults to the local Supabase dev stack for offline / CI environments.
 */
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321';

/**
 * The anonymous (public) API key. Safe to ship in the client bundle.
 * Row-Level Security on every table is the primary guard.
 */
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

if (!supabaseUrl) {
  throw new Error(
    '[config/supabase] EXPO_PUBLIC_SUPABASE_URL is not set. ' +
      'Copy .env.example → .env and fill in your Supabase project URL.'
  );
}

if (!supabaseAnonKey && process.env.NODE_ENV === 'production') {
  log.warn(
    '[config/supabase] EXPO_PUBLIC_SUPABASE_ANON_KEY is empty in production. ' +
      'Authenticated requests will fail.'
  );
}

/**
 * Singleton Supabase client.
 *
 * Configuration notes:
 *  - `autoRefreshToken` keeps JWTs fresh in long-running sessions.
 *  - `persistSession` stores the session token in SecureStore (via the
 *    custom storage adapter wired up in auth/storage.ts if present).
 *  - `detectSessionInUrl` is disabled — React Native has no browser URL bar;
 *    deep-link OAuth tokens are handled via expo-linking instead.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Re-export the SupabaseClient type for convenience so callers never need to
// import directly from @supabase/supabase-js just for the type.
export type { SupabaseClient } from '@supabase/supabase-js';

export default supabase;
