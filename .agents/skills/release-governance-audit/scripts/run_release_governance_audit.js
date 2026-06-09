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

const RULES = [
  { ruleId: 'REL-GOV-001', severity: 'error', category: 'ownership', message: 'CODEOWNERS is missing or does not cover critical repo surfaces.', remediation: 'Add CODEOWNERS entries for app, database, security, CI, and agent suite surfaces.', confidence: 'high' },
  { ruleId: 'REL-GOV-002', severity: 'warn', category: 'dependencies', message: 'Dependabot configuration missing or incomplete.', remediation: 'Configure package-ecosystem updates for npm and GitHub Actions.', confidence: 'high' },
  { ruleId: 'REL-GOV-003', severity: 'error', category: 'release', message: 'Release automation configuration missing.', remediation: 'Keep release-please config and manifest in sync.', confidence: 'high' },
  { ruleId: 'REL-GOV-004', severity: 'warn', category: 'community', message: 'Community health file missing.', remediation: 'Add or maintain README, LICENSE, SECURITY, SUPPORT, CONTRIBUTING, and CODE_OF_CONDUCT.', confidence: 'high' },
  { ruleId: 'REL-GOV-005', severity: 'warn', category: 'changelog', message: 'Changelog or release notes may be stale.', remediation: 'Update CHANGELOG or ensure release automation owns it.', confidence: 'medium' }
];
function runReleaseGovernanceAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, { rootDir: options.rootDir || ROOT, dirs: ['.github','release-please-config.json','.release-please-manifest.json','CHANGELOG.md','CODEOWNERS','README.md'], output: '.tmp/release-governance.json', failOn: 'error', includeTests: true });
  const findings = [];
  const codeownersPaths = ['.github/CODEOWNERS','CODEOWNERS'];
  const codeownersRel = codeownersPaths.find((p) => exists(rootDir,p)) || '';
  if (!codeownersRel) add(findings, 'REL-GOV-001', 'error', 'ownership', '.github/CODEOWNERS', 1, 'CODEOWNERS file is missing.', 'CODEOWNERS', 'Add CODEOWNERS covering critical repo surfaces.');
  else {
    const txt = readText(path.join(rootDir, codeownersRel));
    for (const surface of ['.github','database','supabase','.agents','CLAUDE.md','AGENTS.md']) {
      if (!txt.includes(surface)) add(findings, 'REL-GOV-001', 'error', 'ownership', codeownersRel, 1, `CODEOWNERS does not explicitly cover ${surface}.`, surface, `Add an owner rule for ${surface}.`);
    }
  }
  if (!exists(rootDir, '.github/dependabot.yml')) add(findings, 'REL-GOV-002', 'warn', 'dependencies', '.github/dependabot.yml', 1, 'Dependabot config is missing.', 'dependabot', 'Add npm and github-actions update rules.');
  else {
    const dep = readText(path.join(rootDir,'.github/dependabot.yml'));
    for (const eco of ['npm','github-actions']) if (!dep.includes(eco)) add(findings, 'REL-GOV-002', 'warn', 'dependencies', '.github/dependabot.yml', 1, `Dependabot missing ${eco} ecosystem.`, eco, `Add ${eco} updates.`);
  }
  for (const rel of ['release-please-config.json','.release-please-manifest.json']) if (!exists(rootDir, rel)) add(findings, 'REL-GOV-003', 'error', 'release', rel, 1, `${rel} is missing.`, rel, 'Restore release-please configuration.');
  for (const rel of ['README.md','LICENSE','SECURITY.md','SUPPORT.md','CONTRIBUTING.md','CODE_OF_CONDUCT.md']) if (!exists(rootDir, rel)) add(findings, 'REL-GOV-004', 'warn', 'community', rel, 1, `${rel} is missing.`, rel, 'Add the missing community health file.');
  if (exists(rootDir,'CHANGELOG.md')) {
    const stat = fs.statSync(path.join(rootDir,'CHANGELOG.md'));
    const days = (Date.now() - stat.mtimeMs) / 86400000;
    if (days > 180) add(findings, 'REL-GOV-005', 'warn', 'changelog', 'CHANGELOG.md', 1, `CHANGELOG.md has not changed in about ${Math.round(days)} days.`, 'mtime', 'Confirm release-please owns changelog updates or refresh it.');
  } else add(findings, 'REL-GOV-005', 'warn', 'changelog', 'CHANGELOG.md', 1, 'CHANGELOG.md is missing.', 'CHANGELOG.md', 'Add a changelog or document release automation output.');
  const files = collectFiles(rootDir, args.dirs, { includeTests: true, extensions: new Set(['.md','.json','.yml','.yaml','']) });
  const written = writeAuditArtifacts({ rootDir, auditId: 'release-governance-audit', title: 'Release Governance Audit Report', output: args.output, options: args, findings, manualReviewQueue: findings, notes: ['Checks release automation, ownership, community health, and dependency governance.'], extraJson: { filesScanned: files.length } });
  printSummary('release-governance-audit', written.payload);
  return { ...written.payload, exitCode: written.shouldExitWithFailure ? 2 : 0, jsonPath: written.jsonPath, markdownPath: written.markdownPath, sarifPath: written.sarifPath };
}
if (require.main === module) process.exit(runReleaseGovernanceAudit().exitCode || 0);
module.exports = { runReleaseGovernanceAudit, RULES };
