/**
 * Seed Orchestrator — Expo Local-First Starter Kit
 *
 * Entry point for all baseline demo data seeding.
 *
 * Usage (local):
 *   npx tsx scripts/seed/index.ts
 */

import 'dotenv/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// ANSI helpers (no external dep)
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  bGreen: '\x1b[92m',
  bYellow: '\x1b[93m',
  bRed: '\x1b[91m',
  bCyan: '\x1b[96m',
};

const paint = (col: string, text: string) => `${col}${text}${c.reset}`;

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY ?? '';

const DEMO_USER = {
  email: 'demo@expo-local-first-starter.dev',
  password: 'Demo1234!',
};

function buildClient(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.error(
      paint(c.bRed, '✖') +
        '  Missing SUPABASE_URL / SUPABASE_ANON_KEY in environment.\n' +
        '   Run:  node scripts/setup.js   to configure .env'
    );
    process.exit(1);
  }
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });
}

async function resolveUser(supabase: SupabaseClient): Promise<string> {
  console.log(paint(c.bCyan, '▶') + paint(c.bold, ' Resolving demo user…'));

  // Attempt sign-in first
  const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
    email: DEMO_USER.email,
    password: DEMO_USER.password,
  });

  if (!signInErr && signInData.user) {
    console.log(
      paint(c.bGreen, '  ✔') + `  Signed in as ${DEMO_USER.email} (id: ${signInData.user.id})`
    );
    return signInData.user.id;
  }

  // User doesn't exist — sign up
  console.log(paint(c.bYellow, '  ℹ') + '  User not found — creating demo account…');

  const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
    email: DEMO_USER.email,
    password: DEMO_USER.password,
    options: {
      data: {
        full_name: 'Demo User',
        username: 'demo',
      },
    },
  });

  if (signUpErr || !signUpData.user) {
    throw new Error(`Could not create demo user: ${signUpErr?.message ?? 'unknown error'}`);
  }

  const userId = signUpData.user.id;
  console.log(paint(c.bGreen, '  ✔') + `  Created demo user (id: ${userId})`);
  return userId;
}

async function seedProfileAndSettings(supabase: SupabaseClient, userId: string) {
  console.log(
    paint(c.bCyan, '▶') + paint(c.bold, ' Seeding user profile and notification preferences…')
  );

  // 1. Profile
  await supabase
    .from('user_profiles')
    .upsert(
      {
        id: userId,
        email: DEMO_USER.email,
        display_name: 'Demo User',
        ui_language: 'en',
        onboarding_completed: 1,
        onboarding_completed_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
    .throwOnError();

  // 2. Preferences
  await supabase
    .from('user_notification_preferences')
    .upsert(
      {
        user_id: userId,
        notifications_enabled: 1,
        push_enabled: 1,
        in_app_enabled: 1,
        email_enabled: 1,
        quiet_hours_enabled: 0,
        category_preferences: '{}',
        default_sound: 'default',
        vibration_enabled: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .throwOnError();

  console.log(paint(c.bGreen, '  ✔') + '  Profile and settings seeded successfully!');
}

async function main(): Promise<void> {
  console.log();
  console.log(paint(c.bold + c.bMagenta, '  🌱  Expo Local-First Starter Kit — Baseline Seed'));
  console.log();

  try {
    const supabase = buildClient();
    const userId = await resolveUser(supabase);
    await seedProfileAndSettings(supabase, userId);
    console.log(paint(c.bold + c.bGreen, '\nSeeding completed successfully! 🎉\n'));
    process.exit(0);
  } catch (err: any) {
    console.error(paint(c.bRed, '\n✖  Fatal error during seeding:'), err?.message ?? err);
    process.exit(1);
  }
}

main();
