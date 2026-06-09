#!/usr/bin/env node

/**
 * Self-checking Verification Script for README.md Commands
 *
 * Parses fenced code blocks in README.md and asserts that:
 *   1. All `npm run <x>` or `npm <start|test>` commands refer to scripts in package.json.
 *   2. All `node scripts/<y>.js` commands refer to files that exist.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const readmePath = path.resolve(__dirname, '../README.md');
const packageJsonPath = path.resolve(__dirname, '../package.json');

if (!fs.existsSync(readmePath)) {
  console.error('❌ README.md not found');
  process.exit(1);
}

if (!fs.existsSync(packageJsonPath)) {
  console.error('❌ package.json not found');
  process.exit(1);
}

const readmeContent = fs.readFileSync(readmePath, 'utf8');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const scripts = packageJson.scripts || {};

// Regex to find all fenced code blocks
const codeBlockRegex = /```(?:bash|sh|text)?([\s\S]*?)```/g;
let match;
const commandsToVerify = [];

while ((match = codeBlockRegex.exec(readmeContent)) !== null) {
  const codeBlock = match[1];
  const lines = codeBlock.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    // Check for npm run <script> (handles flags and extra arguments)
    const npmRunMatch = trimmed.match(/npm\s+run\s+([a-zA-Z0-9:-]+)/);
    if (npmRunMatch) {
      commandsToVerify.push({ type: 'npm-run', script: npmRunMatch[1], line: trimmed });
      continue;
    }

    // Check for npm start or npm test
    const npmCmdMatch = trimmed.match(/npm\s+(start|test)/);
    if (npmCmdMatch) {
      commandsToVerify.push({ type: 'npm-run', script: npmCmdMatch[1], line: trimmed });
      continue;
    }

    // Check for node scripts/<script>.js
    const nodeScriptMatch = trimmed.match(/node\s+scripts\/([a-zA-Z0-9_-]+\.js)/);
    if (nodeScriptMatch) {
      commandsToVerify.push({
        type: 'node-script',
        path: `scripts/${nodeScriptMatch[1]}`,
        line: trimmed,
      });
      continue;
    }
  }
}

let errors = 0;
console.log(`\n🔍 Verifying ${commandsToVerify.length} commands from README.md...`);

for (const cmd of commandsToVerify) {
  if (cmd.type === 'npm-run') {
    if (!scripts[cmd.script]) {
      console.error(
        `❌ Script "${cmd.script}" referenced in README line "${cmd.line}" is missing from package.json`
      );
      errors++;
    } else {
      console.log(`  ✔ Script "${cmd.script}" exists in package.json`);
    }
  } else if (cmd.type === 'node-script') {
    const fullPath = path.resolve(__dirname, '..', cmd.path);
    if (!fs.existsSync(fullPath)) {
      console.error(
        `❌ Script file "${cmd.path}" referenced in README line "${cmd.line}" does not exist`
      );
      errors++;
    } else {
      console.log(`  ✔ Script file "${cmd.path}" exists`);
    }
  }
}

if (errors > 0) {
  console.error(`\n❌ Verification failed with ${errors} error(s).\n`);
  process.exit(1);
} else {
  console.log('\n✔ All README commands successfully verified!\n');
  process.exit(0);
}
