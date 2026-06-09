#!/usr/bin/env node

/**
 * Expo Local-First Starter Kit — Reset Local Database
 *
 * Resets the local Supabase PostgreSQL database back to a clean baseline
 * and then optionally runs the TypeScript seed script.
 *
 * Usage:  node scripts/reset-db.js
 *
 * What it does:
 *   1. Runs `supabase db reset --local`  (drops all data, re-applies migrations)
 *   2. Looks for a compiled seed script; if found runs it
 *   3. Prints a success summary
 */

'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// ─────────────────────────────────────────────
// ANSI colour helpers (same palette as setup.js)
// ─────────────────────────────────────────────
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bRed: '\x1b[91m',
  bGreen: '\x1b[92m',
  bYellow: '\x1b[93m',
  bBlue: '\x1b[94m',
  bMagenta: '\x1b[95m',
  bCyan: '\x1b[96m',
};

const paint = (col, text) => `${col}${text}${c.reset}`;

const log = {
  info: (msg) => console.log(`${c.bBlue}ℹ${c.reset}  ${msg}`),
  success: (msg) => console.log(`${c.bGreen}✔${c.reset}  ${msg}`),
  warn: (msg) => console.log(`${c.bYellow}⚠${c.reset}  ${msg}`),
  error: (msg) => console.log(`${c.bRed}✖${c.reset}  ${msg}`),
  step: (label) => console.log(`\n${paint(c.bold + c.bCyan, '▶')} ${paint(c.bold, label)}`),
  divider: () => console.log(paint(c.dim, '─'.repeat(60))),
  blank: () => console.log(),
};

const ROOT_DIR = path.resolve(__dirname, '..');

// ─────────────────────────────────────────────
// Run a shell command with inherited stdio
// Returns true on success, false on failure
// ─────────────────────────────────────────────
function run(cmd, args = [], cwd = ROOT_DIR) {
  const result = spawnSync(cmd, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    cwd,
  });
  return result.status === 0;
}

// ─────────────────────────────────────────────
// 1. Reset the database
// ─────────────────────────────────────────────
function resetDatabase() {
  log.step('Resetting local Supabase database…');
  log.divider();
  log.info(
    [
      'This will:',
      '  • Drop all local data',
      '  • Re-apply every migration in supabase/migrations/',
      '  • Re-run supabase/seed.sql',
    ].join('\n')
  );
  log.blank();

  const ok = run('supabase', ['db', 'reset', '--local']);

  if (!ok) {
    log.blank();
    log.error('`supabase db reset --local` failed.');
    log.info('Is the local Supabase stack running?  Try:  npx supabase start');
    process.exit(1);
  }

  log.blank();
  log.success('Database reset complete — all migrations applied.');
}

// ─────────────────────────────────────────────
// 2. Run the seed script (if available)
// ─────────────────────────────────────────────
function runSeed() {
  log.step('Running seed script…');
  log.divider();

  // Prefer compiled JS (after tsc), fall back to ts-node/tsx for convenience
  const compiledSeed = path.join(ROOT_DIR, 'dist', 'scripts', 'seed', 'index.js');
  const tsSeed = path.join(ROOT_DIR, 'scripts', 'seed', 'index.ts');

  if (fs.existsSync(compiledSeed)) {
    log.info(`Running compiled seed: ${compiledSeed}`);
    log.blank();
    const ok = run('node', [compiledSeed]);
    if (!ok) {
      log.error('Seed script failed — check the output above.');
      process.exit(1);
    }
    log.success('Seed complete.');
    return;
  }

  if (fs.existsSync(tsSeed)) {
    // Try tsx first (faster), then ts-node
    const runner = hasCommand('tsx') ? 'tsx' : hasCommand('ts-node') ? 'ts-node' : null;

    if (!runner) {
      log.warn(
        [
          'TypeScript seed found but no runner available.',
          '  Install tsx:    npm i -D tsx',
          '  Install ts-node: npm i -D ts-node',
          'Skipping seed — run it manually after installing a runner.',
        ].join('\n')
      );
      return;
    }

    log.info(`Running TypeScript seed via ${runner}: ${tsSeed}`);
    log.blank();
    const ok = run(runner, [tsSeed]);
    if (!ok) {
      log.error('Seed script failed — check the output above.');
      process.exit(1);
    }
    log.success('Seed complete.');
    return;
  }

  log.info('No seed script found — skipping.');
  log.info(paint(c.dim, `Expected at: ${compiledSeed} or ${tsSeed}`));
}

/** Check whether a CLI tool is available on PATH */
function hasCommand(cmd) {
  try {
    const r = spawnSync(cmd, ['--version'], {
      stdio: 'ignore',
      shell: process.platform === 'win32',
    });
    return r.status === 0;
  } catch (_) {
    return false;
  }
}

// ─────────────────────────────────────────────
// 3. Summary
// ─────────────────────────────────────────────
function printSummary() {
  log.blank();
  log.divider();
  log.success(paint(c.bold, 'Database is ready! 🎉'));
  log.blank();
  console.log('  Next steps:');
  console.log(`    ${paint(c.bCyan, 'npm start')}          — start Expo dev server`);
  console.log(`    ${paint(c.bCyan, 'supabase studio')}    — open local Supabase Studio`);
  log.blank();
}

// ─────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────
(function main() {
  console.log();
  console.log(paint(c.bold + c.bMagenta, '  🗄️  Expo Local-First Starter Kit — Database Reset'));
  log.blank();

  resetDatabase();
  runSeed();
  printSummary();
})();
