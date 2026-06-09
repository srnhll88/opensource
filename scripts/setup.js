#!/usr/bin/env node

/**
 * Expo Local-First Starter Kit - Interactive Setup Script
 *
 * Guides new developers through the full local setup:
 *   1. Prints ASCII banner
 *   2. Checks prerequisites (Node, npm, Supabase CLI, Docker)
 *   3. Creates .env from .env.example if missing and prompts for values
 *   4. Runs npm install
 *   5. Prints next-step instructions
 *
 * Usage:  node scripts/setup.js
 */

'use strict';

const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

// ─────────────────────────────────────────────
// ANSI colour helpers
// ─────────────────────────────────────────────
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  // Foreground
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  // Bright foreground
  bRed: '\x1b[91m',
  bGreen: '\x1b[92m',
  bYellow: '\x1b[93m',
  bBlue: '\x1b[94m',
  bMagenta: '\x1b[95m',
  bCyan: '\x1b[96m',
  bWhite: '\x1b[97m',
};

/** Wrap text with colour codes */
const paint = (colour, text) => `${colour}${text}${c.reset}`;

// ─────────────────────────────────────────────
// Logging helpers
// ─────────────────────────────────────────────
const log = {
  info: (msg) => console.log(`${c.bBlue}ℹ${c.reset}  ${msg}`),
  success: (msg) => console.log(`${c.bGreen}✔${c.reset}  ${msg}`),
  warn: (msg) => console.log(`${c.bYellow}⚠${c.reset}  ${msg}`),
  error: (msg) => console.log(`${c.bRed}✖${c.reset}  ${msg}`),
  step: (n, total, msg) =>
    console.log(`\n${paint(c.bold + c.bCyan, `[${n}/${total}]`)} ${paint(c.bold, msg)}`),
  divider: () => console.log(paint(c.dim, '─'.repeat(60))),
  blank: () => console.log(),
};

// ─────────────────────────────────────────────
// ASCII Banner
// ─────────────────────────────────────────────
function printBanner() {
  const banner = `
${paint(c.bMagenta, '  ╔╦╗╔═╗╔╗ ╦╦  ╔═╗  ╔═╗╔╦╗╔╦╗  ╔╦╗╔═╗╔╦╗╔═╗╦  ╔═╗╔╦╗╔═╗')}
${paint(c.bMagenta, '  ║║║║ ║╠╩╗║║  ║╣   ╠═╣║║║║║║   ║ ║╣ ║║║╠═╝║  ╠═╣ ║ ║╣ ')}
${paint(c.bMagenta, '  ╩ ╩╚═╝╚═╝╩╩═╝╚═╝  ╩ ╩╩ ╩╩ ╩   ╩ ╚═╝╩ ╩╩  ╩═╝╩ ╩ ╩ ╚═╝')}

${paint(c.bold + c.bCyan, '  🚀  Expo Local-First Starter Kit  —  Local Setup Wizard')}
${paint(c.dim, '  React Native · Expo · Supabase · PowerSync')}
`;
  console.log(banner);
  log.divider();
  log.blank();
}

// ─────────────────────────────────────────────
// Shell helpers
// ─────────────────────────────────────────────

/** Run a command and return trimmed stdout, or null on failure */
function tryExec(cmd) {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch (_) {
    return null;
  }
}

/** Run a command and stream its output to the terminal */
function runLive(cmd, opts = {}) {
  const result = spawnSync(cmd, {
    shell: true,
    stdio: 'inherit',
    ...opts,
  });
  return result.status === 0;
}

// ─────────────────────────────────────────────
// Prerequisites check
// ─────────────────────────────────────────────

const TOTAL_STEPS = 5;

function checkPrerequisites() {
  log.step(1, TOTAL_STEPS, 'Checking prerequisites');
  log.divider();

  let allGood = true;

  // ── Node.js ──────────────────────────────
  const nodeVer = tryExec('node --version');
  if (!nodeVer) {
    log.error('Node.js is not installed. Please install Node 18+ from https://nodejs.org');
    allGood = false;
  } else {
    const major = parseInt(nodeVer.replace('v', '').split('.')[0], 10);
    if (major < 18) {
      log.error(`Node.js ${nodeVer} detected — version 18+ is required.`);
      allGood = false;
    } else {
      log.success(`Node.js ${paint(c.bGreen, nodeVer)}`);
    }
  }

  // ── npm ──────────────────────────────────
  const npmVer = tryExec('npm --version');
  if (!npmVer) {
    log.error('npm is not installed or not on PATH.');
    allGood = false;
  } else {
    log.success(`npm ${paint(c.bGreen, 'v' + npmVer)}`);
  }

  // ── Supabase CLI ─────────────────────────
  const supaVer = tryExec('supabase --version');
  if (!supaVer) {
    log.warn(
      [
        'Supabase CLI is not installed.',
        '  Install: https://supabase.com/docs/guides/cli/getting-started',
        '  macOS:   brew install supabase/tap/supabase',
        '  Windows: scoop install supabase',
      ].join('\n')
    );
    // Not fatal — developers may run remote-only
  } else {
    log.success(`Supabase CLI ${paint(c.bGreen, supaVer)}`);
  }

  // ── Docker ───────────────────────────────
  const dockerOut = tryExec('docker info --format "{{.ServerVersion}}"');
  if (!dockerOut) {
    log.warn(
      [
        'Docker does not appear to be running.',
        '  Docker Desktop is required for the local Supabase stack.',
        '  Download: https://www.docker.com/products/docker-desktop',
      ].join('\n')
    );
    // Not fatal — developers may target a remote project
  } else {
    log.success(`Docker Engine ${paint(c.bGreen, dockerOut)}`);
  }

  log.blank();
  if (!allGood) {
    log.error('One or more required tools are missing. Please fix them and re-run setup.');
    process.exit(1);
  }

  return true;
}

// ─────────────────────────────────────────────
// .env setup
// ─────────────────────────────────────────────

const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');
const ENV_EX_PATH = path.join(ROOT_DIR, '.env.example');

/** Replace a KEY=value line in an env file string */
function setEnvValue(content, key, value) {
  const regex = new RegExp(`^(${key}=).*`, 'm');
  if (regex.test(content)) {
    return content.replace(regex, `$1${value}`);
  }
  // Key not present — append it
  return `${content.trimEnd()}\n${key}=${value}\n`;
}

async function setupEnv(rl) {
  log.step(2, TOTAL_STEPS, 'Environment configuration (.env)');
  log.divider();

  if (fs.existsSync(ENV_PATH)) {
    log.info('.env already exists — skipping copy.');
    log.blank();
    return;
  }

  // Copy template
  if (!fs.existsSync(ENV_EX_PATH)) {
    log.warn('.env.example not found — creating a minimal .env file.');
    fs.writeFileSync(
      ENV_PATH,
      [
        '# Auto-generated by scripts/setup.js',
        'EXPO_PUBLIC_SUPABASE_URL=',
        'EXPO_PUBLIC_SUPABASE_ANON_KEY=',
        'EXPO_PUBLIC_POWERSYNC_URL=',
        '',
      ].join('\n')
    );
  } else {
    fs.copyFileSync(ENV_EX_PATH, ENV_PATH);
    log.success('Copied .env.example → .env');
  }

  log.blank();
  log.info(paint(c.bold, 'Please provide your project credentials.'));
  log.info(paint(c.dim, 'These can be found in your Supabase and PowerSync dashboards.'));
  log.blank();

  const ask = (question) =>
    new Promise((resolve) => {
      rl.question(`  ${paint(c.bCyan, '?')} ${question}: `, (ans) => resolve(ans.trim()));
    });

  // Prompt for each value
  const supabaseUrl = await ask('SUPABASE_URL        (e.g. https://abc.supabase.co)');
  const anonKey = await ask('SUPABASE_ANON_KEY   (starts with eyJ…)');
  const powersyncUrl = await ask(
    'POWERSYNC_URL       (e.g. https://xyz.powersync.journeyapps.com)'
  );

  // Write values into .env
  let envContent = fs.readFileSync(ENV_PATH, 'utf8');
  envContent = setEnvValue(envContent, 'EXPO_PUBLIC_SUPABASE_URL', supabaseUrl);
  envContent = setEnvValue(envContent, 'EXPO_PUBLIC_SUPABASE_ANON_KEY', anonKey);
  envContent = setEnvValue(envContent, 'EXPO_PUBLIC_POWERSYNC_URL', powersyncUrl);
  fs.writeFileSync(ENV_PATH, envContent);

  log.blank();
  log.success('.env configured successfully!');
  log.blank();
}

// ─────────────────────────────────────────────
// npm install
// ─────────────────────────────────────────────

function installDependencies() {
  log.step(3, TOTAL_STEPS, 'Installing npm dependencies');
  log.divider();
  log.info('Running npm install — this may take a minute…');
  log.blank();

  const ok = runLive('npm install', { cwd: ROOT_DIR });

  log.blank();
  if (!ok) {
    log.error('npm install failed. Check the output above for details.');
    process.exit(1);
  }
  log.success('Dependencies installed successfully!');
  log.blank();
}

// ─────────────────────────────────────────────
// Summary / next steps
// ─────────────────────────────────────────────

function printNextSteps() {
  log.step(4, TOTAL_STEPS, 'Setup complete! 🎉');
  log.divider();
  log.blank();

  console.log(paint(c.bold, '  Next steps:'));
  log.blank();

  const steps = [
    ['1', '🐳', 'Start the local Supabase stack (requires Docker):', '   npx supabase start'],
    ['2', '🌱', 'Apply migrations & seed the local database:', '   node scripts/reset-db.js'],
    ['3', '📱', 'Start the Expo development server:', '   npm start'],
    ['4', '🔍', '(Optional) Open Supabase Studio:', '   npx supabase studio'],
  ];

  for (const [n, emoji, label, cmd] of steps) {
    console.log(`  ${paint(c.bMagenta, `Step ${n}`)}  ${emoji}  ${label}`);
    console.log(`         ${paint(c.bCyan + c.bold, cmd)}`);
    log.blank();
  }

  log.divider();
  console.log(
    `  ${paint(c.dim, 'Docs:')}  ${paint(c.cyan, 'https://github.com/srnhll88/opensource')}`
  );
  log.blank();
}

// ─────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────

async function main() {
  printBanner();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    checkPrerequisites();
    await setupEnv(rl);
    installDependencies();
    printNextSteps();
  } catch (err) {
    log.blank();
    log.error(`Unexpected error: ${err.message}`);
    log.info('Please file an issue at https://github.com/srnhll88/opensource/issues');
    process.exitCode = 1;
  } finally {
    rl.close();
  }
}

main();
