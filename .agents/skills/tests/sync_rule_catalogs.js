#!/usr/bin/env node
const path = require('path');
const { buildSkillRuleCatalogs, compareRuleCatalogFiles, writeRuleCatalogFiles } = require('../_shared/rule_catalog');

function parseArgs(argv) {
  const args = {
    root: path.resolve(__dirname, '..', '..', '..'),
    check: false,
    write: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const raw = argv[index];
    if (raw === '--root' && argv[index + 1]) {
      args.root = path.resolve(argv[++index]);
      continue;
    }
    if (raw.startsWith('--root=')) {
      args.root = path.resolve(raw.slice('--root='.length));
      continue;
    }
    if (raw === '--check') {
      args.check = true;
      continue;
    }
    if (raw === '--write') {
      args.write = true;
      continue;
    }
  }
  if (!args.check && !args.write) args.write = true;
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const catalogs = buildSkillRuleCatalogs(args.root);
  if (args.write) {
    writeRuleCatalogFiles(args.root, catalogs);
  }
  if (args.check) {
    const mismatches = compareRuleCatalogFiles(args.root, catalogs);
    if (mismatches.length > 0) {
      console.error('Rule catalog drift detected:');
      mismatches.forEach((item) => console.error(`- ${item.skillId}: ${item.path}`));
      process.exit(1);
    }
  }
  const generatedSkills = catalogs.filter((item) => item.records.length > 0).length;
  console.log(`[sync-rule-catalogs] processed ${generatedSkills} rule-bearing skills.`);
}

if (require.main === module) {
  main();
}
