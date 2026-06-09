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
  { ruleId: 'AGT-INT-001', severity: 'error', category: 'generator', message: 'Claude wrapper references a non-existent skill generator path.', remediation: 'Use .agents/skills/_tools/build-claude-skills.mjs and regenerate Claude skills.', confidence: 'high' },
  { ruleId: 'AGT-INT-002', severity: 'error', category: 'locales', message: 'Instruction surface does not preserve the canonical en/tr/es/ar locale contract.', remediation: 'Update the instruction file to mention all four supported locales.', confidence: 'high' },
  { ruleId: 'AGT-INT-003', severity: 'warn', category: 'paths', message: 'Instruction surface contains stale absolute file:// paths or non-portable local paths.', remediation: 'Use repo-relative paths only.', confidence: 'medium' },
  { ruleId: 'AGT-INT-004', severity: 'error', category: 'source-of-truth', message: 'Claude skill mirror appears to be hand-edited or missing canonical source warning.', remediation: 'Regenerate .claude/skills from .agents/skills.', confidence: 'medium' },
  { ruleId: 'AGT-INT-005', severity: 'warn', category: 'stale-claims', message: 'Instruction references absent legacy folders.', remediation: 'Remove fictional path claims and ground guidance in the current repo tree.', confidence: 'high' }
];
function runAgentInstructionIntegrityAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, { rootDir: options.rootDir || ROOT, dirs: ['AGENTS.md','CLAUDE.md','.agents','.claude','.github','.cursorrules'], output: '.tmp/agent-instruction-integrity.json', failOn: 'error', includeTests: true });
  const instructionFiles = collectFiles(rootDir, args.dirs, { includeTests: true, extensions: new Set(['.md','.yaml','.yml','.json','.js','.mjs','']) });
  const findings = [];
  const legacyPattern = /(?:^|[`'"\s])(gamesnew|games|server\/src|ui_latest|shared\/templates|features\/(?:planner|goals|activities|books))(?:[`'"\s/]|$)/;
  for (const filePath of instructionFiles) {
    const rel = relativeToRoot(rootDir, filePath);
    const text = readText(filePath);
    if (!text) continue;
    const badGeneratorMatch = text.match(/\.agents\/skills\/tools\/build-claude-skills\.mjs/);
    if (badGeneratorMatch) {
      const badPath = '.agents/skills/' + 'tools/build-claude-skills.mjs';
      add(findings, 'AGT-INT-001', 'error', 'generator', rel, lineOf(text, badGeneratorMatch[0]), 'Non-existent Claude skill generator path documented.', badPath, 'Change to .agents/skills/_tools/build-claude-skills.mjs and regenerate generated wrappers.');
    }
    if (/localization|locale|i18n|translation/i.test(text)) {
      const hasAll = ['en','tr','es','ar'].every((l) => new RegExp(`(?:^|[^a-z])${l}(?:[^a-z]|$)`, 'i').test(text));
      const authoritativeInstructionFiles = new Set([
        'AGENTS.md',
        'CLAUDE.md',
        '.cursorrules',
        '.github/AGENTS.md',
        '.github/copilot-instructions.md',
        '.github/pull_request_template.md',
        '.agents/skills/AGENTS.md',
        '.agents/skills/README.md',
        '.claude/README.md'
      ]);
      const isAuthoritativeInstruction = authoritativeInstructionFiles.has(rel);
      if (!hasAll && isAuthoritativeInstruction) {
        add(findings, 'AGT-INT-002', 'error', 'locales', rel, lineOf(text, 'local'), 'Locale guidance omits one or more canonical locales en/tr/es/ar.', 'locale/i18n instruction', 'Update to require parity across en, tr, es, and ar, including RTL review for ar.');
      }
    }
    if (/file:\/\/\/[a-z]:\//i.test(text) || /d:\\opensource/i.test(text)) {
      add(findings, 'AGT-INT-003', 'warn', 'paths', rel, lineOf(text, 'file:///'), 'Non-portable absolute local path appears in instructions.', 'file:///...', 'Replace with repo-relative paths.');
    }
    const auditsStalePaths = /(?:^|\/)(?:AGENTS|README|SKILL|CHANGELOG|MAINTENANCE_GUIDE|REPO_CONTEXT|REPO_HOTSPOTS_BY_SKILL|END_TO_END_WORKFLOWS|SKILL_SELECTION_MATRIX)\.md$/.test(rel)
      || rel.endsWith('/references/operating-playbook.md')
      || rel.endsWith('/references/repo-testing-system.md')
      || rel === '.cursorrules'
      || rel.startsWith('.claude/')
      || rel === '.github/AGENTS.md'
      || rel === '.github/copilot-instructions.md';
    const legacy = auditsStalePaths ? text.match(legacyPattern) : null;
    if (legacy) {
      const idx = text.indexOf(legacy[0]);
      const context = text.slice(Math.max(0, idx - 180), Math.min(text.length, idx + 220));
      const explicitlyAbsent = /absent|not in this repo|do not exist|intentionally NOT|fictional|legacy|do not invent/i.test(context);
      if (!explicitlyAbsent) add(findings, 'AGT-INT-005', 'warn', 'stale-claims', rel, lineOf(text, legacy[0]), `Instruction references absent legacy path token "${legacy[1]}".`, legacy[0], 'Remove or explicitly list as absent-only context.');
    }
    if (rel.startsWith('.claude/skills/') && rel.endsWith('/SKILL.md') && !text.includes('Canonical source of truth')) {
      add(findings, 'AGT-INT-004', 'error', 'source-of-truth', rel, 1, 'Generated Claude skill wrapper lacks canonical source warning.', rel, 'Regenerate from .agents/skills using the generator.');
    }
  }
  for (const required of ['AGENTS.md','CLAUDE.md','.agents/skills/AGENTS.md','.claude/README.md','.agents/skills/_tools/build-claude-skills.mjs']) {
    if (!exists(rootDir, required)) add(findings, 'AGT-INT-004', 'error', 'source-of-truth', required, 1, `Required instruction source ${required} is missing.`, required, 'Restore the canonical instruction file.');
  }
  const written = writeAuditArtifacts({ rootDir, auditId: 'agent-instruction-integrity-audit', title: 'Agent Instruction Integrity Audit Report', output: args.output, options: args, findings, manualReviewQueue: findings, notes: ['Audits AI-agent instruction drift, generated wrapper paths, and stale repo claims.'], extraJson: { filesScanned: instructionFiles.length } });
  printSummary('agent-instruction-integrity-audit', written.payload);
  return { ...written.payload, exitCode: written.shouldExitWithFailure ? 2 : 0, jsonPath: written.jsonPath, markdownPath: written.markdownPath, sarifPath: written.sarifPath };
}
if (require.main === module) process.exit(runAgentInstructionIntegrityAudit().exitCode || 0);
module.exports = { runAgentInstructionIntegrityAudit, RULES };
