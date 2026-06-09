#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const args = { root: process.cwd() };
  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i];
    if (raw === '--root' && argv[i + 1]) { args.root = path.resolve(argv[i + 1]); i += 1; continue; }
    if (raw.startsWith('--root=')) { args.root = path.resolve(raw.slice('--root='.length)); continue; }
  }
  return args;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readText(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

const args = parseArgs(process.argv.slice(2));
const skillsRoot = path.join(args.root, '.agents', 'skills');
const manifest = readJson(path.join(skillsRoot, 'SUITE_MANIFEST.json'));
const catalog = readJson(path.join(skillsRoot, 'COMMAND_CATALOG.json'));
const catalogMap = new Map((catalog.skills || []).map((entry) => [entry.id, entry]));
const errors = [];

for (const entry of manifest.skills || []) {
  const skillRoot = path.join(skillsRoot, entry.id);
  const catalogEntry = catalogMap.get(entry.id);
  if (!catalogEntry) {
    errors.push(`missing command-catalog entry for ${entry.id}`);
    continue;
  }
  const contractPath = path.join(args.root, entry.skillContractPath || '');
  const playbookPath = path.join(args.root, entry.operatingPlaybookPath || '');
  if (!entry.skillContractPath || !fs.existsSync(contractPath)) errors.push(`${entry.id} missing skillContractPath or file.`);
  if (!entry.operatingPlaybookPath || !fs.existsSync(playbookPath)) errors.push(`${entry.id} missing operatingPlaybookPath or file.`);
  if (!catalogEntry.skillContractPath || !fs.existsSync(path.join(args.root, catalogEntry.skillContractPath))) errors.push(`${entry.id} catalog missing skillContractPath or file.`);
  if (!catalogEntry.operatingPlaybookPath || !fs.existsSync(path.join(args.root, catalogEntry.operatingPlaybookPath))) errors.push(`${entry.id} catalog missing operatingPlaybookPath or file.`);
  const contract = readJson(contractPath);
  const playbook = readText(playbookPath);
  const readme = readText(path.join(skillRoot, 'README.md'));
  const skill = readText(path.join(skillRoot, 'SKILL.md'));
  if (contract.skillId !== entry.id) errors.push(`${entry.id} contract skillId drifted.`);
  if (String(contract.primaryScript || '') !== String(entry.primaryScript || '')) errors.push(`${entry.id} contract primaryScript drifted from manifest.`);
  if (String(contract.featureCommand || '') !== String(catalogEntry.featureCommand || '')) errors.push(`${entry.id} contract featureCommand drifted from command catalog.`);
  if (!Array.isArray(contract.repoHotspots) || contract.repoHotspots.length < 3) errors.push(`${entry.id} contract repoHotspots coverage is too small.`);
  if (!Array.isArray(contract.manualVerification) || contract.manualVerification.length < 2) errors.push(`${entry.id} contract manualVerification is incomplete.`);
  if (!Array.isArray(contract.falsePositiveGuards) || contract.falsePositiveGuards.length < 2) errors.push(`${entry.id} contract falsePositiveGuards is incomplete.`);
  if (!Array.isArray(contract.readFirst) || contract.readFirst.length < 2) errors.push(`${entry.id} contract readFirst is incomplete.`);
  if (!playbook.includes('## Repo hotspots to inspect first')) errors.push(`${entry.id} playbook missing hotspot section.`);
  if (!playbook.includes('## Manual verification after fixes')) errors.push(`${entry.id} playbook missing manual verification section.`);
  if (!playbook.includes('skill-contract.json')) errors.push(`${entry.id} playbook missing machine-readable contract pointer.`);
  for (const docText of [readme, skill]) {
    if (!docText.includes('references/skill-contract.json')) errors.push(`${entry.id} docs missing skill-contract reference.`);
    if (!docText.includes('references/operating-playbook.md')) errors.push(`${entry.id} docs missing operating-playbook reference.`);
  }
  if (entry.primaryScript) {
    const scriptText = readText(path.join(args.root, entry.primaryScript));
    if (!scriptText.includes('--root')) errors.push(`${entry.id} script usage does not mention --root.`);
    if (entry.supportsChangedFiles && !scriptText.includes('--changed-files')) errors.push(`${entry.id} script usage does not mention --changed-files.`);
  }
}

if (errors.length > 0) {
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}
console.log(`PASS skill-contract validation (${manifest.skills.length} skills)`);
