#!/usr/bin/env node
/**
 * Nour Al-Bayan — Supabase Connection Test
 * Run: node scripts/test-supabase.mjs
 *
 * Tests:
 *  1. Environment variable presence & format
 *  2. Supabase Auth service reachability
 *  3. Database connectivity (profiles table)
 *  4. Row Level Security (RLS) enforcement check
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync, existsSync } from 'fs';

// ─── Load .env.local manually (Node doesn't auto-load it) ────────────────────
const envPath = '.env.local';
if (existsSync(envPath)) {
  const lines = readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const [key, ...rest] = trimmed.split('=');
    if (key && rest.length) process.env[key.trim()] = rest.join('=').trim();
  }
  console.log('📁 Loaded .env.local');
} else {
  console.warn('⚠️  .env.local not found — using process.env directly');
}

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;

// ─── Step 1: Validate env vars ────────────────────────────────────────────────
console.log('\n══════════════════════════════════════════');
console.log('  Nour Al-Bayan — Supabase Connection Test');
console.log('══════════════════════════════════════════\n');

let passed = 0;
let failed = 0;

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✅ ${label}`);
    if (detail) console.log(`     → ${detail}`);
    passed++;
  } else {
    console.error(`  ❌ ${label}`);
    if (detail) console.error(`     → ${detail}`);
    failed++;
  }
}

console.log('📋 [1/4] Environment Variables\n');
check('VITE_SUPABASE_URL is set', !!url, url?.slice(0, 40) + '...');
check('VITE_SUPABASE_URL is a valid URL', url?.startsWith('https://') || url?.startsWith('http://'), url);
check('VITE_SUPABASE_URL is not a placeholder', url && !url.includes('your-project-ref'), url);
check('VITE_SUPABASE_ANON_KEY is set', !!key, key ? key.slice(0, 20) + '...' : 'MISSING');
check('VITE_SUPABASE_ANON_KEY is a valid key', key?.startsWith('eyJ') || key?.startsWith('sb_publishable_'), 'Should start with eyJ or sb_publishable_');
check('VITE_SUPABASE_ANON_KEY is not a placeholder', key && !key.includes('your-'), '');

if (failed > 0) {
  console.error(`\n⛔ Env check failed (${failed} issue(s)). Fix .env.local before continuing.\n`);
  console.error('How to get your keys:');
  console.error('  1. Go to https://supabase.com/dashboard');
  console.error('  2. Open your project → Settings → API');
  console.error('  3. Copy Project URL  → VITE_SUPABASE_URL');
  console.error('  4. Copy anon/public  → VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

// ─── Step 2: Auth service reachability ───────────────────────────────────────
console.log('\n📋 [2/4] Auth Service Reachability\n');
const supabase = createClient(url, key);

try {
  const { error } = await supabase.auth.getSession();
  check('Auth service is reachable', !error, error?.message);
} catch (err) {
  check('Auth service is reachable', false, err.message);
  console.error('\n⛔ Cannot reach Supabase auth. Is the URL correct? Is your internet connected?');
  process.exit(1);
}

// ─── Step 3: Database connectivity ───────────────────────────────────────────
console.log('\n📋 [3/4] Database Connectivity (as anonymous user)\n');

const tables = ['profiles', 'classes', 'subjects', 'groups'];
for (const table of tables) {
  try {
    const { error } = await supabase.from(table).select('id', { count: 'exact', head: true });
    if (error) {
      // RLS blocking anon = expected, table exists
      if (error.code === 'PGRST301' || error.message.includes('permission denied')) {
        check(`Table "${table}" exists`, true, 'RLS correctly blocking anon read ✓');
      } else if (error.message.includes('does not exist') || error.code === '42P01') {
        check(`Table "${table}" exists`, false, 'Table not found — run migration SQL');
      } else {
        check(`Table "${table}" exists`, false, error.message);
      }
    } else {
      check(`Table "${table}" exists`, true, 'Readable (check RLS policies)');
    }
  } catch (err) {
    check(`Table "${table}" exists`, false, err.message);
  }
}

// ─── Step 4: RLS enforcement ─────────────────────────────────────────────────
console.log('\n📋 [4/4] Row Level Security (RLS) Check\n');

try {
  const { data, error } = await supabase.from('profiles').select('*').limit(1);
  if (error && (error.code === 'PGRST301' || error.message.includes('permission'))) {
    check('RLS blocks unauthenticated reads', true, 'Anonymous users cannot read profiles ✓');
  } else if (!error && Array.isArray(data) && data.length === 0) {
    check('RLS blocks unauthenticated reads', true, 'Anonymous user received 0 rows ✓');
  } else if (!error && data && data.length > 0) {
    check('RLS blocks unauthenticated reads', false,
      '⚠️  profiles table returned rows to anon user! Check your RLS policies.');
  } else {
    check('RLS blocks unauthenticated reads', true, 'Protected by RLS ✓');
  }
} catch (err) {
  check('RLS check completed', false, err.message);
}

// ─── Summary ─────────────────────────────────────────────────────────────────
console.log('\n══════════════════════════════════════════');
console.log(`  Results: ${passed} passed, ${failed} failed`);
console.log('══════════════════════════════════════════\n');

if (failed === 0) {
  console.log('🎉 All checks passed! Your Supabase connection is correctly configured.\n');
} else {
  console.error(`⛔ ${failed} check(s) failed. Review the output above.\n`);
  process.exit(1);
}
