#!/usr/bin/env node

/**
 * Expo Local-First Starter Kit — Teardown Local Services
 *
 * Gracefully stops the local Supabase stack (Docker containers).
 *
 * Usage:  node scripts/teardown.js
 *
 * What it does:
 *   1. Runs `supabase stop`
 *   2. Prints confirmation
 */

'use strict';

const { spawnSync } = require('child_process');
const path = require('path');

// ─────────────────────────────────────────────
// ANSI colour helpers
// ─────────────────────────────────────────────
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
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
  blank: () => console.log(),
  divider: () => console.log(paint(c.dim, '─'.repeat(60))),
};

const ROOT_DIR = path.resolve(__dirname, '..');

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

/** Run a command with inherited stdio. Returns true on success. */
function run(cmd, args = []) {
  const result = spawnSync(cmd, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    cwd: ROOT_DIR,
  });
  return result.status === 0;
}

/** Check whether a CLI tool is available on PATH. */
function hasCommand(cmd) {
  const r = spawnSync(cmd, ['--version'], {
    stdio: 'ignore',
    shell: process.platform === 'win32',
  });
  return r.status === 0;
}

// ─────────────────────────────────────────────
// Stop Supabase
// ─────────────────────────────────────────────
function stopSupabase() {
  log.blank();
  log.info(paint(c.bold, 'Stopping local Supabase services…'));
  log.divider();

  if (!hasCommand('supabase')) {
    log.warn('Supabase CLI not found — nothing to stop.');
    log.info('Install it from https://supabase.com/docs/guides/cli/getting-started');
    return false;
  }

  log.info('Running: supabase stop');
  log.blank();

  const ok = run('supabase', ['stop']);

  log.blank();

  if (!ok) {
    log.warn(
      [
        '`supabase stop` exited with a non-zero code.',
        'The containers may already be stopped, or the CLI could not reach Docker.',
        'You can stop containers manually with:  docker compose down',
      ].join('\n')
    );
    return false;
  }

  return true;
}

// ─────────────────────────────────────────────
// Summary
// ─────────────────────────────────────────────
function printSummary(stopped) {
  log.divider();
  if (stopped) {
    log.success(paint(c.bold, 'Local Supabase services stopped. 🛑'));
    log.blank();
    console.log('  To restart:');
    console.log(`    ${paint(c.bCyan, 'npx supabase start')}`);
    console.log(`    ${paint(c.bCyan, 'npm start')}`);
  } else {
    log.info('Services may already be stopped or were not running.');
    console.log(`  To start fresh, run: ${paint(c.bCyan, 'npx supabase start')}`);
  }
  log.blank();
}

// ─────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────
(function main() {
  console.log();
  console.log(
    paint(c.bold + c.bMagenta, '  🛑  Expo Local-First Starter Kit — Teardown Local Services')
  );

  const stopped = stopSupabase();
  printSummary(stopped);
})();
