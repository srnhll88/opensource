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

const args = parseArgs(process.argv.slice(2));
const skillsRoot = path.join(args.root, '.agents', 'skills');
const manifest = JSON.parse(fs.readFileSync(path.join(skillsRoot, 'SUITE_MANIFEST.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(skillsRoot, 'COMMAND_CATALOG.json'), 'utf8'));
const manifestIds = new Set(manifest.skills.map((entry) => entry.id));
const catalogMap = new Map(catalog.skills.map((entry) => [entry.id, entry]));
const errors = [];

for (const entry of manifest.skills) {
  const catalogEntry = catalogMap.get(entry.id);
  if (!catalogEntry) {
    errors.push(`Catalog is missing ${entry.id}`);
    continue;
  }
  if (String(catalogEntry.primaryScript || '') !== String(entry.primaryScript || '')) {
    errors.push(`${entry.id} primaryScript drifted between manifest and catalog.`);
  }
  if (String(catalogEntry.skillContractPath || '') !== String(entry.skillContractPath || '')) {
    errors.push(`${entry.id} skillContractPath drifted between manifest and catalog.`);
  }
  if (String(catalogEntry.operatingPlaybookPath || '') !== String(entry.operatingPlaybookPath || '')) {
    errors.push(`${entry.id} operatingPlaybookPath drifted between manifest and catalog.`);
  }
  if (entry.primaryScript) {
    const commandTexts = [catalogEntry.featureCommand, catalogEntry.patchCommand, catalogEntry.advancedCommand].filter(Boolean);
    const secondary = Array.isArray(entry.secondaryScripts) ? entry.secondaryScripts : [];
    const allKnownScripts = [entry.primaryScript].concat(secondary);
    if (!commandTexts.some((command) => allKnownScripts.some((script) => String(command).includes(script)))) {
      errors.push(`${entry.id} catalog commands do not reference a known script.`);
    }
  } else if (!catalogEntry.outputs || !catalogEntry.outputs.some((item) => /guidance only|no executable/i.test(item))) {
    errors.push(`${entry.id} reference skill must advertise guidance-only outputs in the catalog.`);
  }
  (catalogEntry.followUpSkills || []).forEach((skillId) => {
    if (!manifestIds.has(skillId)) errors.push(`${entry.id} follow-up references unknown skill ${skillId}`);
  });
}

for (const workflow of catalog.workflows || []) {
  (workflow.steps || []).forEach((step) => {
    if (!manifestIds.has(step.skill)) errors.push(`Workflow ${workflow.id} references unknown skill ${step.skill}`);
  });
}

if (errors.length > 0) {
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}
console.log(`PASS command-catalog coverage (${catalog.skills.length} skills, ${(catalog.workflows || []).length} workflows)`);
