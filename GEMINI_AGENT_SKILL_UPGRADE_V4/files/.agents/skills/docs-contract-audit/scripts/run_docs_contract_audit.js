#!/usr/bin/env node
// CLI options supported: --root, --changed-files, --changed-files-file, --output, --suppressions, --strict-suppressions
const fs = require('fs');
const path = require('path');
const {
  parseCommonArgsWithRoot,
  collectFiles,
  readText,
  lineOfIndex,
  relativeToRoot,
  writeAuditArtifacts,
  printSummary,
} = require('../../_shared/audit_toolkit');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
function exists(root, rel) { return fs.existsSync(path.join(root, rel)); }
function add(findings, ruleId, severity, category, file, line, message, evidence, remediation, confidence='high') {
  findings.push({ ruleId, severity, category, file, line: line || 1, message, evidence: String(evidence || '').slice(0, 240), remediation, confidence });
}
function lineOf(text, needle) { const idx = text.indexOf(needle); return idx >= 0 ? lineOfIndex(text, idx) : 1; }
function pathExistsWithVariants(root, rel) {
  if (exists(root, rel)) return true;
  const variants = ['.ts', '.tsx', '.js', '.jsx', '.json', '.md', '.yaml', '.yml'];
  for (const ext of variants) if (exists(root, rel + ext)) return true;
  for (const ext of variants) if (exists(root, rel + '/index' + ext)) return true;
  return false;
}

const RULES = [
  { ruleId: 'DOC-CON-001', severity: 'error', category: 'commands', message: 'Documented npm script does not exist in package.json.', remediation: 'Fix the docs or add the script.', confidence: 'high' },
  { ruleId: 'DOC-CON-002', severity: 'warn', category: 'paths', message: 'Docs reference a repo path that does not exist.', remediation: 'Update the path or mark it explicitly absent.', confidence: 'medium' },
  { ruleId: 'DOC-CON-003', severity: 'error', category: 'architecture', message: 'Docs conflict with canonical local-first architecture rules.', remediation: 'Align docs with PowerSync/local SQLite as the app data path.', confidence: 'high' },
  { ruleId: 'DOC-CON-004', severity: 'warn', category: 'freshness', message: 'Important generated docs may need regeneration after schema or command changes.', remediation: 'Run docs generation/verification and update committed docs.', confidence: 'medium' }
];
function runDocsContractAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, { rootDir: options.rootDir || ROOT, dirs: ['README.md','docs','AGENTS.md','CLAUDE.md','.github','.agents/skills'], output: '.tmp/docs-contract.json', failOn: 'error', includeTests: true });
  const files = collectFiles(rootDir, args.dirs, { includeTests: true, extensions: new Set(['.md','.mdx','.json','.yaml','.yml']) });
  let pkg = {}; try { pkg = JSON.parse(readText(path.join(rootDir,'package.json')) || '{}'); } catch {}
  const scripts = new Set(Object.keys(pkg.scripts || {}));
  const findings = [];
  for (const filePath of files) {
    const rel = relativeToRoot(rootDir, filePath);
    const text = readText(filePath);
    for (const match of text.matchAll(/npm\s+run\s+([a-z0-9:_-]+)/gi)) {
      if (!scripts.has(match[1])) add(findings, 'DOC-CON-001', 'error', 'commands', rel, lineOfIndex(text, match.index), `Documented npm script "${match[1]}" is not present in package.json.`, match[0], 'Update docs or add the missing npm script.');
    }
    for (const match of text.matchAll(/`((?:features|auth|notifications|database|design-system-v2|localization|supabase|docs|\.github|\.agents|\.claude)\/[^`\s,;)]+)`/g)) {
      const clean = match[1].replace(/[.,;:)]+$/, '');
      if (clean.includes('#')) continue;
      const idx = match.index || 0;
      const context = text.slice(Math.max(0, idx - 180), Math.min(text.length, idx + 220));
      const explicitlyAbsent = /absent|does not exist|not in this repo|intentionally NOT|optional|when absent|fictional/i.test(context);
      if (!pathExistsWithVariants(rootDir, clean) && !clean.includes('<') && !clean.includes('*') && !explicitlyAbsent) add(findings, 'DOC-CON-002', 'warn', 'paths', rel, lineOfIndex(text, match.index), `Referenced path ${clean} does not exist.`, clean, 'Correct the path or state explicitly that it is absent.');
    }
    if (/Supabase\s+(?:REST|client|from\(\))\s+(?:for|is).*CRUD/i.test(text) && !/Never|Do not|avoid/i.test(text.slice(Math.max(0, text.search(/Supabase\s+(?:REST|client|from\(\))/i)-80), text.search(/Supabase\s+(?:REST|client|from\(\))/i)+160))) {
      add(findings, 'DOC-CON-003', 'error', 'architecture', rel, lineOf(text, 'Supabase'), 'Docs may imply direct Supabase CRUD is acceptable in app code.', 'Supabase CRUD', 'Clarify that app CRUD must go through local SQLite/PowerSync.');
    }
    if (/database\/schema\.ts|sync-rules\.yaml/.test(text) && !/db:generate-docs|verify:docs/.test(text) && rel.startsWith('docs/')) {
      add(findings, 'DOC-CON-004', 'warn', 'freshness', rel, lineOf(text, 'database/schema.ts'), 'Schema-related doc does not mention regeneration/verification commands.', 'schema docs', 'Mention npm run db:generate-docs and npm run verify:docs where appropriate.');
    }
  }
  const written = writeAuditArtifacts({ rootDir, auditId: 'docs-contract-audit', title: 'Docs Contract Audit Report', output: args.output, options: args, findings, manualReviewQueue: findings, notes: ['Checks docs commands, paths, and core architecture claims against repo reality.'], extraJson: { filesScanned: files.length } });
  printSummary('docs-contract-audit', written.payload);
  return { ...written.payload, exitCode: written.shouldExitWithFailure ? 2 : 0, jsonPath: written.jsonPath, markdownPath: written.markdownPath, sarifPath: written.sarifPath };
}
if (require.main === module) process.exit(runDocsContractAudit().exitCode || 0);
module.exports = { runDocsContractAudit, RULES };
