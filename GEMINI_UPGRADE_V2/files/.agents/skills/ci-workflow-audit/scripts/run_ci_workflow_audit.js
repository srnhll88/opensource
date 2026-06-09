#!/usr/bin/env node
// CI Workflow Audit
// CLI options supported: --root, --changed-files, --changed-files-file, --output, --suppressions, --strict-suppressions, --fail-on
//
// Statically audits .github/workflows/*.yml for: required quality gates,
// unpinned third-party actions (supply-chain), hardcoded secrets, and
// missing least-privilege permissions blocks.
const path = require('path');
const fs = require('fs');
const {
  parseCommonArgsWithRoot,
  readText,
  lineOfIndex,
  relativeToRoot,
  writeAuditArtifacts,
  printSummary,
} = require('../../_shared/audit_toolkit');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const DEFAULT_DIRS = ['.github/workflows'];

// Rule catalog (generated rule-catalog.json/rules.md/checklist.md are derived from these literals).
const RULES = [
  {
    ruleId: 'CI-WF-001',
    severity: 'error',
    category: 'gates',
    message: 'A required CI quality gate is not wired into any GitHub Actions workflow.',
    remediation: 'Add the missing gate (lint, typecheck, test, e2e, i18n:check, perf:check) as a CI step so regressions are blocked before merge.',
    confidence: 'high',
  },
  {
    ruleId: 'CI-WF-002',
    severity: 'warn',
    category: 'supply-chain',
    message: 'A third-party GitHub Action is not pinned to a full-length commit SHA.',
    remediation: 'Pin actions to an immutable 40-character commit SHA (e.g. uses: owner/repo@<sha>) to prevent supply-chain tampering via moved tags.',
    confidence: 'medium',
  },
  {
    ruleId: 'CI-WF-003',
    severity: 'error',
    category: 'secrets',
    message: 'A possible hardcoded credential was detected in a workflow file.',
    remediation: 'Move the value into encrypted repository/organization secrets and reference it via the secrets.* context instead of inlining it.',
    confidence: 'medium',
  },
  {
    ruleId: 'CI-WF-004',
    severity: 'warn',
    category: 'permissions',
    message: 'Workflow does not declare an explicit least-privilege permissions block.',
    remediation: 'Add a top-level permissions: block (e.g. permissions: contents: read) so the workflow does not inherit broad default GITHUB_TOKEN scopes.',
    confidence: 'high',
  },
];

// Required quality gates: keyword that must appear somewhere across all workflows.
const REQUIRED_GATES = [
  { id: 'lint', label: 'lint', patterns: [/\blint\b/i] },
  { id: 'typecheck', label: 'typecheck', patterns: [/typecheck/i, /tsc\s+--noEmit/i] },
  { id: 'test', label: 'test (jest)', patterns: [/\bjest\b/i, /run\s+test\b/i, /\bnpm\s+test\b/i] },
  { id: 'e2e', label: 'e2e (maestro)', patterns: [/maestro/i, /\be2e\b/i] },
  { id: 'i18n', label: 'i18n:check', patterns: [/i18n:check/i, /check-translations/i] },
  { id: 'perf', label: 'perf:check', patterns: [/perf:check/i, /measure-bundle/i] },
];

const SHA_RE = /^[0-9a-f]{40}$/i;
const SECRET_PATTERNS = [
  { name: 'AWS access key id', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'private key block', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  {
    name: 'inline credential assignment',
    re: /\b(password|passwd|secret|token|api[_-]?key|access[_-]?key|client[_-]?secret)\b\s*[:=]\s*["'][^"'\n${}]{12,}["']/i,
  },
];

function listWorkflowFiles(rootDir) {
  const dir = path.join(rootDir, '.github', 'workflows');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /\.ya?ml$/i.test(f))
    .map((f) => path.join(dir, f));
}

function runCiWorkflowAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/ci-workflow-audit.json',
    failOn: 'none',
  });

  const findings = [];
  const files = listWorkflowFiles(rootDir);
  const corpus = files.map((fp) => ({ rel: relativeToRoot(rootDir, fp), text: readText(fp) || '' }));
  const joined = corpus.map((c) => c.text).join('\n');

  // CI-WF-001: required gates present somewhere across the suite.
  for (const gate of REQUIRED_GATES) {
    const present = gate.patterns.some((re) => re.test(joined));
    if (!present) {
      findings.push({
        ruleId: 'CI-WF-001',
        severity: 'error',
        category: 'gates',
        file: '.github/workflows/ci.yml',
        line: 1,
        message: `Required CI quality gate "${gate.label}" is not wired into any workflow.`,
        evidence: `missing gate: ${gate.id}`,
        remediation: `Add a CI step that runs the "${gate.label}" gate so regressions are blocked before merge.`,
      });
    }
  }

  for (const { rel, text } of corpus) {
    if (!text) continue;
    const lines = text.split(/\r?\n/);

    // CI-WF-002: unpinned third-party actions.
    const usesRe = /uses:\s*([^\s#]+)/g;
    let m;
    while ((m = usesRe.exec(text)) !== null) {
      const ref = m[1].trim().replace(/['"]/g, '');
      if (ref.startsWith('./') || ref.startsWith('docker://')) continue; // local / docker refs
      const at = ref.lastIndexOf('@');
      const pin = at >= 0 ? ref.slice(at + 1) : '';
      if (!SHA_RE.test(pin)) {
        findings.push({
          ruleId: 'CI-WF-002',
          severity: 'warn',
          category: 'supply-chain',
          file: rel,
          line: lineOfIndex(text, m.index),
          message: `Action "${ref}" is not pinned to a full-length commit SHA.`,
          evidence: ref,
          remediation: 'Pin to an immutable 40-character commit SHA to prevent moved-tag supply-chain attacks.',
        });
      }
    }

    // CI-WF-003: hardcoded secrets (skip the secrets.* context references).
    lines.forEach((lineText, idx) => {
      if (lineText.includes('${{') && /secrets\./.test(lineText)) return;
      for (const sp of SECRET_PATTERNS) {
        if (sp.re.test(lineText)) {
          findings.push({
            ruleId: 'CI-WF-003',
            severity: 'error',
            category: 'secrets',
            file: rel,
            line: idx + 1,
            message: `Possible hardcoded credential (${sp.name}) in workflow file.`,
            evidence: lineText.trim().slice(0, 120),
            remediation: 'Move the value into encrypted secrets and reference the secrets.* context instead.',
          });
          break;
        }
      }
    });

    // CI-WF-004: explicit least-privilege permissions block.
    if (!/^permissions:/m.test(text)) {
      findings.push({
        ruleId: 'CI-WF-004',
        severity: 'warn',
        category: 'permissions',
        file: rel,
        line: 1,
        message: 'Workflow does not declare an explicit top-level permissions block.',
        evidence: 'no top-level permissions: key',
        remediation: 'Add permissions: (e.g. contents: read) to avoid inheriting broad default GITHUB_TOKEN scopes.',
      });
    }
  }

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'ci-workflow-audit',
    title: 'CI Workflow Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue: findings,
    notes: [
      'Statically audits .github/workflows for required gates, action pinning, secret leakage, and least-privilege permissions.',
    ],
    extraJson: { filesScanned: corpus.length },
  });

  printSummary('ci-workflow-audit', written.payload);

  return {
    ...written.payload,
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

if (require.main === module) {
  const result = runCiWorkflowAudit();
  process.exit(result.exitCode || 0);
}

module.exports = { runCiWorkflowAudit, RULES };
