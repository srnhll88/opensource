#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const args = { root: process.cwd() };
  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i];
    if (raw === '--root' && argv[i + 1]) {
      args.root = path.resolve(argv[i + 1]);
      i += 1;
      continue;
    }
    if (raw.startsWith('--root=')) {
      args.root = path.resolve(raw.slice('--root='.length));
      continue;
    }
  }
  return args;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function normalizePattern(pattern) {
  return String(pattern || '')
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/\/$/, '')
    .replace(/<feature>/g, '*');
}

function wildcardToRegex(pattern) {
  const escaped = normalizePattern(pattern)
    .replace(/[|\\{}()[\]^$+?.]/g, '\\$&')
    .replace(/\*\*/g, '::DOUBLESTAR::')
    .replace(/\*/g, '[^/]*')
    .replace(/::DOUBLESTAR::/g, '.*');
  return new RegExp(`^${escaped}(?:/.*)?$`);
}

function listRelativePaths(rootDir) {
  const output = [];
  const stack = ['.'];
  while (stack.length > 0) {
    const current = stack.pop();
    const abs = path.resolve(rootDir, current);
    const entries = fs.readdirSync(abs, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.expo') continue;
      const rel = current === '.' ? entry.name : `${current}/${entry.name}`;
      const normalized = rel.replace(/\\/g, '/').replace(/\/$/, '');
      output.push(normalized);
      if (entry.isDirectory()) stack.push(rel);
    }
  }
  return output;
}

const args = parseArgs(process.argv.slice(2));
const skillsRoot = path.join(args.root, '.agents', 'skills');
const manifest = readJson(path.join(skillsRoot, 'SUITE_MANIFEST.json'));
const repoPaths = listRelativePaths(args.root);
const errors = [];

for (const entry of manifest.skills || []) {
  const contractPath = path.join(args.root, entry.skillContractPath || '');
  const contract = readJson(contractPath);
  for (const item of contract.readFirst || []) {
    const regex = wildcardToRegex(item.path || '');
    if (!repoPaths.some((candidate) => regex.test(candidate))) {
      errors.push(`${entry.id} readFirst path does not resolve in repo: ${item.path}`);
    }
  }
  for (const item of contract.repoHotspots || []) {
    const regex = wildcardToRegex(item.path || '');
    if (!repoPaths.some((candidate) => regex.test(candidate))) {
      errors.push(`${entry.id} repoHotspot path does not resolve in repo: ${item.path}`);
    }
  }
}

if (errors.length > 0) {
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}
console.log(`PASS repo-hotspot coverage (${manifest.skills.length} skills)`);
