import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// ─── Environment Variable Validation ────────────────────────────────────────
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const REQUIRED_VARS = {
  VITE_SUPABASE_URL: supabaseUrl,
  VITE_SUPABASE_ANON_KEY: supabaseAnonKey,
} as const;

const missingVars = Object.entries(REQUIRED_VARS)
  .filter(([, v]) => !v || v.startsWith('your-') || v.startsWith('https://your-'))
  .map(([k]) => k);

if (missingVars.length > 0) {
  console.error(
    `%c⛔ Supabase Configuration Error`,
    'color: #ef4444; font-weight: bold; font-size: 14px;'
  );
  console.error(
    `Missing or placeholder environment variables:\n  ${missingVars.join('\n  ')}\n\n` +
    `📋 To fix:\n` +
    `  1. Open ".env.local" in your project root\n` +
    `  2. Go to: https://supabase.com/dashboard → Your Project → Settings → API\n` +
    `  3. Copy "Project URL" → VITE_SUPABASE_URL\n` +
    `  4. Copy "anon/public" key → VITE_SUPABASE_ANON_KEY\n` +
    `  5. Restart the dev server (npm run dev)`
  );
}

// ─── Detect Environment ───────────────────────────────────────────────────────
const isLocal = supabaseUrl?.includes('127.0.0.1') || supabaseUrl?.includes('localhost');

if (isLocal && import.meta.env.DEV) {
  console.info('%c🔧 Supabase: Running against LOCAL instance', 'color: #f59e0b; font-weight: bold;');
} else if (supabaseUrl && !missingVars.length && import.meta.env.DEV) {
  console.info('%c☁️  Supabase: Connected to PRODUCTION cloud', 'color: #10b981; font-weight: bold;');
}

// ─── Client Singleton ─────────────────────────────────────────────────────────
export const supabase: SupabaseClient = createClient(
  supabaseUrl ?? 'https://placeholder.supabase.co',
  supabaseAnonKey ?? 'placeholder-key',
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      storageKey: 'bayan-auth',   // namespaced to avoid collisions
    },
    global: {
      headers: {
        'x-app-name': 'nour-al-bayan-pwa',
      },
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);

// ─── Connection Health Check (dev only) ───────────────────────────────────────
if (import.meta.env.DEV && supabaseUrl && !missingVars.length) {
  supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .then(({ error, count }) => {
      if (error) {
        console.error('❌ Supabase DB connection failed:', error.message);
        if (error.message.includes('relation "public.profiles" does not exist')) {
          console.warn(
            '📋 Tables not found. Run the migration:\n' +
            '   Go to Supabase Dashboard → SQL Editor → paste supabase/migrations/001_initial_schema.sql'
          );
        }
      } else {
        console.info(`✅ Supabase DB connected — profiles table has ${count ?? 0} rows`);
      }
    });
}

export default supabase;
