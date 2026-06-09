#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const {
  parseCommonArgs,
  parseCsv,
  relativeToRoot,
  writeAuditArtifacts,
  loadJson,
  inferFeatureFromRelativePath,
  inferOwnerFromRelativePath,
  inferSingleFeatureFromPaths,
  getRepoSummary,
  resolveChangedFiles,
  buildSidecarPaths,
} = require('../../_shared/audit_toolkit');
const { runSkillAccessibilityAudit } = require('../../accessibility-audit/scripts/run_accessibility_audit');
const { runSkillDataIntegrityAudit } = require('../../data-integrity-audit/scripts/run_data_integrity_audit');
const { runSkillI18nAudit } = require('../../i18n-audit/scripts/run_i18n_audit');
const { runSkillOfflineSyncAudit } = require('../../offline-sync-audit/scripts/run_offline_sync_audit');
const { runSkillPerformanceAudit } = require('../../performance-audit/scripts/run_performance_audit');
const { auditFeature } = require('../../feature-security-audit/scripts/run_feature_security_audit');
const { runSkillTestingQualityAudit } = require('../../testing-quality-audit/scripts/run_testing_quality_audit');
const { runSkillDesignSystemAudit } = require('../../design-system-compat-auditor/scripts/run_design_system_audit');
const { runFeatureDeepAudit } = require('../../feature-deep-audit/scripts/run_deep_scanner');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const DEFAULT_DIRS = ['features'];
const AUDITS = {
  accessibility: {
    skill: 'accessibility-audit',
    script: '.agents/skills/accessibility-audit/scripts/run_accessibility_audit.js',
    kind: 'dirs',
    owner: 'accessibility',
  },
  'data-integrity': {
    skill: 'data-integrity-audit',
    script: '.agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js',
    kind: 'dirs',
    owner: 'data-platform',
  },
  i18n: {
    skill: 'i18n-audit',
    script: '.agents/skills/i18n-audit/scripts/run_i18n_audit.js',
    kind: 'dirs',
    owner: 'localization',
  },
  'offline-sync': {
    skill: 'offline-sync-audit',
    script: '.agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js',
    kind: 'dirs',
    owner: 'sync-platform',
  },
  performance: {
    skill: 'performance-audit',
    script: '.agents/skills/performance-audit/scripts/run_performance_audit.js',
    kind: 'dirs',
    owner: 'performance',
  },
  'deep-audit': {
    skill: 'feature-deep-audit',
    script: '.agents/skills/feature-deep-audit/scripts/run_deep_scanner.js',
    kind: 'feature',
    owner: 'repo',
  },
  security: {
    skill: 'feature-security-audit',
    script: '.agents/skills/feature-security-audit/scripts/run_feature_security_audit.js',
    kind: 'feature-security',
    owner: 'security',
  },
  'testing-quality': {
    skill: 'testing-quality-audit',
    script: '.agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js',
    kind: 'dirs',
    owner: 'testing',
  },
  ui: {
    skill: 'design-system-compat-auditor',
    script: '.agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js',
    kind: 'dirs-report',
    owner: 'ui-platform',
  },
};
const OWNER_ORDER = ['security', 'data-platform', 'sync-platform', 'ui-platform', 'accessibility', 'performance', 'localization', 'testing', 'repo'];

function ownerRank(owner) {
  const normalized = String(owner || '').trim();
  const explicitRank = OWNER_ORDER.indexOf(normalized);
  if (explicitRank >= 0) return explicitRank;
  if (normalized.startsWith('feature:')) return OWNER_ORDER.indexOf('repo');
  return OWNER_ORDER.length + 1;
}
const IN_PROCESS_RUNNERS = {
  accessibility: (rootDir, childArgs) => runSkillAccessibilityAudit({ rootDir, argv: childArgs }),
  'data-integrity': (rootDir, childArgs) => runSkillDataIntegrityAudit({ rootDir, argv: childArgs }),
  i18n: (rootDir, childArgs) => runSkillI18nAudit({ rootDir, argv: childArgs }),
  'offline-sync': (rootDir, childArgs) => runSkillOfflineSyncAudit({ rootDir, argv: childArgs }),
  performance: (rootDir, childArgs) => runSkillPerformanceAudit({ rootDir, argv: childArgs }),
  'deep-audit': (rootDir, childArgs) => runFeatureDeepAudit({ rootDir, argv: childArgs }),
  'testing-quality': (rootDir, childArgs) => runSkillTestingQualityAudit({ rootDir, argv: childArgs }),
  ui: (rootDir, childArgs) => runSkillDesignSystemAudit({ rootDir, argv: childArgs }),
};

function classifyBucket(auditId, finding = {}) {
  const normalizedAuditId = String(auditId || '').toLowerCase();
  const category = String(finding.category || '').toLowerCase();
  const message = String(finding.message || '').toLowerCase();
  const ruleId = String(finding.ruleId || '').toLowerCase();

  if (normalizedAuditId === 'security') {
    return 'security-scope';
  }
  if (
    normalizedAuditId === 'testing-quality' ||
    category.includes('coverage') ||
    ruleId.includes('coverage') ||
    message.includes('coverage')
  ) {
    return 'coverage-gap';
  }
  if (normalizedAuditId === 'data-integrity') {
    return 'data-integrity';
  }
  return normalizedAuditId || 'general';
}

function printUsage() {
  console.log('Usage: node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js [--dirs=<csv>] [--only=<csv>] [--skip=<csv>] [--feature=<name>] [--changed-files=<csv>] [--changed-files-file=<path>] [--output=<path>] [--work-dir=<path>] [--root=<path>] [--fail-fast]');
}

function parseArgs(argv, rootDir = ROOT) {
  const args = parseCommonArgs(argv, {
    rootDir,
    dirs: DEFAULT_DIRS,
    output: '.tmp/audit-triage-summary.skill.json',
    failOn: 'error',
  });
  args.only = parseCsv(args.extras.only || '');
  args.skip = parseCsv(args.extras.skip || '');
  args.failFast = args.extras['fail-fast'] === true;
  args.workDir = typeof args.extras['work-dir'] === 'string' ? args.extras['work-dir'] : '';
  return args;
}

function deriveWorkDir(rootDir, args) {
  if (args.workDir) {
    return path.resolve(rootDir, args.workDir);
  }
  const outputPath = path.resolve(rootDir, args.output || '.tmp/audit-triage-summary.skill.json');
  const extension = path.extname(outputPath).toLowerCase();
  const basePath = extension === '.json' ? outputPath.slice(0, -extension.length) : outputPath;
  return `${basePath}.artifacts`;
}

function toRelativeOutputPath(rootDir, targetPath) {
  if (!targetPath) return '';
  const absolute = path.isAbsolute(targetPath) ? targetPath : path.resolve(rootDir, targetPath);
  return relativeToRoot(rootDir, absolute);
}

function selectAudits(args) {
  let selected = Object.keys(AUDITS);
  if (args.only.length > 0) selected = selected.filter((id) => args.only.includes(id));
  if (args.skip.length > 0) selected = selected.filter((id) => !args.skip.includes(id));
  return selected;
}

function resolveFeatureSelection(args) {
  if (args.feature) {
    return { featureName: args.feature, source: 'feature-arg' };
  }
  for (const dir of args.dirs || []) {
    const feature = inferFeatureFromRelativePath(dir);
    if (feature && !['auth', 'notifications', 'games', 'shared'].includes(feature)) {
      return { featureName: feature, source: 'dirs-scope' };
    }
  }
  const changedFeature = inferSingleFeatureFromPaths(args.changedFiles || []);
  if (changedFeature) {
    return { featureName: changedFeature, source: 'changed-files' };
  }
  return { featureName: '', source: 'unresolved' };
}

function inferFeatureName(args) {
  return resolveFeatureSelection(args).featureName;
}

function normalizeRuleId(value, fallbackCategory = '') {
  const primary = String(value || '').trim();
  if (primary) return primary;
  const fallback = String(fallbackCategory || '').trim();
  if (!fallback) return 'UNSPECIFIED';
  return fallback.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'UNSPECIFIED';
}

function severityRank(value) {
  const normalized = String(value || '').toLowerCase();
  if (['critical'].includes(normalized)) return 0;
  if (['high', 'error'].includes(normalized)) return 1;
  if (['medium', 'warn', 'warning'].includes(normalized)) return 2;
  if (['low'].includes(normalized)) return 3;
  return 4;
}

function normalizeFindings(auditId, payload) {
  const findings = Array.isArray(payload?.findings) ? payload.findings : Array.isArray(payload?.violations) ? payload.violations : [];
  return findings.map((finding) => ({
    auditId,
    owner: finding.file ? inferOwnerFromRelativePath(finding.file) : AUDITS[auditId].owner,
    fallbackOwner: AUDITS[auditId].owner,
    ruleId: normalizeRuleId(finding.ruleId || finding.code, finding.category || auditId),
    severity: finding.severity || 'info',
    file: finding.file || '',
    line: Number(finding.line || 1),
    category: finding.category || auditId,
    message: finding.message || '',
    evidence: finding.evidence || '',
    confidence: finding.confidence || '',
    remediation: finding.remediation || finding.fix || '',
  }));
}

function dedupeFindings(findings) {
  const seen = new Set();
  const result = [];
  for (const finding of findings) {
    const key = [finding.auditId, finding.ruleId, finding.file, finding.line, finding.message].join('::');
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(finding);
  }
  return result;
}

function runAudit(rootDir, workDir, auditId, args, featureName) {
  const config = AUDITS[auditId];
  const childArgs = [];
  const baseOutputAbsolute = path.join(workDir, `${auditId}.json`);
  const baseOutput = relativeToRoot(rootDir, baseOutputAbsolute);
  let payloadPath = baseOutputAbsolute;
  let reportDir = '';
  if (config.kind === 'feature-security') {
    if (!featureName) {
      return {
        auditId,
        skill: config.skill,
        skipped: true,
        reason: 'No feature name could be inferred from --dirs or --feature for feature-security-audit.',
      };
    }
    reportDir = relativeToRoot(rootDir, path.join(workDir, auditId));
    childArgs.push(`--feature=${featureName}`);
    childArgs.push(`--report-dir=${reportDir}`);
    payloadPath = path.join(workDir, auditId, `${featureName}-security-report.json`);
  } else if (config.kind === 'feature') {
    if (!featureName) {
      return {
        auditId,
        skill: config.skill,
        skipped: true,
        reason: 'No feature name could be inferred from --dirs or --feature for the selected feature-level audit.',
      };
    }
    childArgs.push(`--feature=${featureName}`);
    childArgs.push(`--output=${baseOutput}`);
  } else {
    childArgs.push(`--dirs=${(args.dirs || []).join(',')}`);
    childArgs.push(`--output=${baseOutput}`);
  }
  if (config.kind === 'dirs-report') childArgs.push('--mode=report');
  childArgs.push('--fail-on=none');
  if (args.includeTests) childArgs.push('--include-tests');
  if (Array.isArray(args.changedFiles) && args.changedFiles.length > 0) childArgs.push(`--changed-files=${args.changedFiles.join(',')}`);
  if (args.changedFilesFile) childArgs.push(`--changed-files-file=${args.changedFilesFile}`);

  try {
    let result;
    if (auditId === 'security') {
      const securityResult = auditFeature({
        root: rootDir,
        feature: featureName,
        strict: false,
        includeTests: args.includeTests,
        reportDir,
        changedFiles: args.changedFiles,
      });
      result = {
        exitCode: 0,
        jsonPath: securityResult.jsonReportPath,
      };
    } else {
      const runner = IN_PROCESS_RUNNERS[auditId];
      result = runner
        ? runner(rootDir, childArgs)
        : {
            exitCode: 1,
            error: `No in-process runner registered for ${auditId}.`,
          };
    }

    const resultJsonPath = result?.jsonPath || result?.outputPath || '';
    const resultMarkdownPath = result?.markdownPath || result?.markdownReportPath || '';
    const resultSarifPath = result?.sarifPath || result?.sarifReportPath || '';
    const effectivePayloadPath = resultJsonPath ? path.resolve(rootDir, resultJsonPath) : payloadPath;
    const payload = loadJson(effectivePayloadPath, null);
    return {
      auditId,
      skill: config.skill,
      command: `node ${config.script} ${childArgs.join(' ')}`.trim(),
      exitCode: Number(result?.exitCode || 0),
      stdout: '',
      stderr: String(result?.error || '').trim().slice(-1200),
      payload,
      outputPaths: {
        json: toRelativeOutputPath(rootDir, resultJsonPath || effectivePayloadPath),
        markdown: toRelativeOutputPath(rootDir, resultMarkdownPath),
        sarif: toRelativeOutputPath(rootDir, resultSarifPath),
      },
    };
  } catch (error) {
    return {
      auditId,
      skill: config.skill,
      command: `node ${config.script} ${childArgs.join(' ')}`.trim(),
      exitCode: 1,
      stdout: '',
      stderr: String(error?.stack || error?.message || error).slice(-1200),
      payload: loadJson(payloadPath, null),
      outputPaths: {
        json: toRelativeOutputPath(rootDir, payloadPath),
        markdown: '',
        sarif: '',
      },
    };
  }
}

function buildQueue(findings) {
  return dedupeFindings(findings)
    .sort((a, b) => {
      return severityRank(a.severity) - severityRank(b.severity) ||
        ownerRank(a.owner) - ownerRank(b.owner) ||
        String(a.file).localeCompare(String(b.file)) ||
        a.line - b.line;
    })
    .map((finding) => ({
      ...finding,
      queueLabel: severityRank(finding.severity) <= 1 ? 'merge-blocker' : severityRank(finding.severity) === 2 ? 'should-fix' : 'follow-up',
    }));
}

function collectRunFailures(runs) {
  return (runs || [])
    .filter((run) => !run?.skipped && Number(run?.exitCode || 0) !== 0)
    .map((run) => ({
      auditId: run.auditId,
      skill: run.skill,
      exitCode: Number(run.exitCode || 0),
      command: run.command || '',
      stderr: String(run.stderr || '').trim(),
      stdout: String(run.stdout || '').trim(),
      outputPaths: run.outputPaths || {},
    }));
}

function determineExitCode(queue, runFailures) {
  if ((runFailures || []).length > 0) return 1;
  return (queue || []).some((item) => ['critical', 'high', 'error'].includes(String(item.severity).toLowerCase())) ? 2 : 0;
}

function sumFilesScanned(runs) {
  return (runs || []).reduce((total, run) => {
    const payload = run?.payload || {};
    return total + Number(payload?.summary?.filesScanned || payload?.filesScanned || payload?.scannedFilesCount || 0);
  }, 0);
}

function renderMarkdown(queue, runs, outputPath, featureName, meta = {}) {
  const runFailures = Array.isArray(meta.runFailures) ? meta.runFailures : [];
  const lines = [];
  lines.push('# Audit Triage Summary');
  lines.push('');
  lines.push(`- Generated: ${new Date().toISOString()}`);
  lines.push(`- Output: ${outputPath}`);
  lines.push(`- Feature: ${featureName || 'n/a'}`);
  lines.push(`- Feature source: ${meta.featureSource || 'unresolved'}`);
  lines.push(`- Work dir: ${meta.workDir || 'n/a'}`);
  lines.push(`- Changed-files filter: ${(meta.changedFiles || []).length > 0 ? meta.changedFiles.join(', ') : 'none'}`);
  lines.push(`- Runs: ${runs.length}`);
  lines.push(`- Queue items: ${queue.length}`);
  lines.push(`- Run failures: ${runFailures.length}`);
  lines.push('');
  lines.push('## Runs');
  lines.push('');
  for (const run of runs) {
    if (run.skipped) {
      lines.push(`- ${run.auditId}: skipped (${run.reason})`);
      continue;
    }
    lines.push(`- ${run.auditId}: exit ${run.exitCode} | skill=${run.skill}`);
    lines.push(`  - Command: \`${run.command}\``);
    if (run.outputPaths?.json || run.outputPaths?.markdown || run.outputPaths?.sarif) {
      lines.push(`  - Artifacts: ${[run.outputPaths?.json, run.outputPaths?.markdown, run.outputPaths?.sarif].filter(Boolean).join(', ')}`);
    }
  }
  if (runFailures.length > 0) {
    lines.push('');
    lines.push('## Failed Runs');
    lines.push('');
    for (const failure of runFailures) {
      lines.push(`- ${failure.auditId}: exit ${failure.exitCode} | skill=${failure.skill}`);
      if (failure.command) lines.push(`  - Command: \`${failure.command}\``);
      if (failure.stderr) lines.push(`  - Stderr: \`${failure.stderr.slice(0, 220)}\``);
      if (failure.outputPaths?.json || failure.outputPaths?.markdown || failure.outputPaths?.sarif) {
        lines.push(`  - Artifacts: ${[failure.outputPaths?.json, failure.outputPaths?.markdown, failure.outputPaths?.sarif].filter(Boolean).join(', ')}`);
      }
    }
  }
  lines.push('');
  lines.push('## Remediation Queue');
  lines.push('');
  for (const item of queue.slice(0, 200)) {
    lines.push(`- [${item.queueLabel}] [${item.auditId}] [${item.ruleId}] ${item.message}`);
    if (item.file) lines.push(`  - File: ${item.file}:${item.line}`);
    if (item.owner) lines.push(`  - Owner: ${item.owner}`);
    if (item.remediation) lines.push(`  - Remediation: ${item.remediation}`);
    if (item.evidence) lines.push(`  - Evidence: \`${String(item.evidence).slice(0, 220)}\``);
  }
  if (queue.length > 200) lines.push(`- ... ${queue.length - 200} more queue items in the JSON report.`);
  return `${lines.join('\n')}\n`;
}

function buildOutputPaths(rootDir, outputArg) {
  const { jsonPath, markdownPath } = buildSidecarPaths(rootDir, outputArg, '.tmp/audit-triage-summary.skill.json');
  return {
    jsonPath,
    markdownPath,
  };
}

function loadReportPayload(rootDir, outputPath) {
  const resolved = path.resolve(rootDir, outputPath);
  return loadJson(resolved, null);
}

function buildCompatFixQueue(findings) {
  const auditOrder = ['security', 'deep-audit', 'data-integrity', 'offline-sync', 'accessibility', 'performance', 'i18n', 'testing-quality', 'ui'];
  const grouped = new Map();
  for (const finding of findings) {
    const bucket = classifyBucket(finding.auditId, finding);
    const groupKey = bucket === 'coverage-gap'
      ? bucket
      : `${finding.file || 'repo'}`;
    if (!grouped.has(groupKey)) {
      grouped.set(groupKey, {
        bucket,
        findings: [],
      });
    }
    grouped.get(groupKey).findings.push(finding);
  }

  return Array.from(grouped.values())
    .map(({ bucket, findings: bucketFindings }) => {
      const sorted = [...bucketFindings].sort((left, right) => {
        const severityDelta = severityRank(left.severity) - severityRank(right.severity);
        if (severityDelta !== 0) return severityDelta;
        const leftAuditRank = auditOrder.indexOf(left.auditId);
        const rightAuditRank = auditOrder.indexOf(right.auditId);
        return (leftAuditRank === -1 ? 99 : leftAuditRank) - (rightAuditRank === -1 ? 99 : rightAuditRank);
      });
      const primary = sorted[0];
      const auditIds = Array.from(new Set(sorted.map((item) => item.auditId)));
      return {
        bucket,
        blockingLevel: bucket === 'coverage-gap'
          ? 'coverage-gap'
          : severityRank(primary.severity) <= 1
            ? 'merge-blocker'
            : 'should-fix',
        primaryOwner: {
          auditId: primary.auditId,
          owner: primary.owner || primary.fallbackOwner || '',
          file: primary.file || '',
          line: primary.line || 1,
          message: primary.message || '',
        },
        secondaryAudits: auditIds.slice(1),
        rerunAudits: auditIds,
        evidenceCount: sorted.length,
      };
    })
    .sort((left, right) => {
      const levelOrder = { 'merge-blocker': 0, 'coverage-gap': 1, 'should-fix': 2 };
      return (levelOrder[left.blockingLevel] ?? 9) - (levelOrder[right.blockingLevel] ?? 9);
    });
}

function runAuditTriageCompatibility(rootDir, args, runAuditSuiteImpl) {
  const suiteRun = runAuditSuiteImpl({
    rootDir,
    args,
  });
  const suiteReport = suiteRun?.report || {};
  const results = Array.isArray(suiteReport.results) ? suiteReport.results : [];
  const normalizedFindings = [];

  for (const result of results) {
    const auditId = result.auditId;
    const payload = loadReportPayload(rootDir, result.outputPath);
    if (payload) {
      normalizedFindings.push(
        ...normalizeFindings(auditId, payload).map((finding) => {
          const fileValue = String(finding.file || '');
          const absoluteFile = path.isAbsolute(fileValue) ? fileValue : path.resolve(rootDir, fileValue);
          return {
            ...finding,
            file: relativeToRoot(rootDir, absoluteFile),
          };
        })
      );
    }
  }

  const fixQueue = buildCompatFixQueue(normalizedFindings);
  const report = {
    summary: {
      issueCount: fixQueue.length,
    },
    fixQueue,
    suiteReport,
  };

  const outputPaths = buildOutputPaths(rootDir, args.output);
  fs.mkdirSync(path.dirname(outputPaths.jsonPath), { recursive: true });
  fs.writeFileSync(outputPaths.jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  fs.writeFileSync(
    outputPaths.markdownPath,
    [
      '# Audit Triage Summary',
      '',
      `- Queue items: ${fixQueue.length}`,
      '',
      ...fixQueue.map((item) => `- ${item.blockingLevel}: ${item.primaryOwner.auditId}`),
      '',
    ].join('\n'),
    'utf8'
  );

  return {
    outputPath: outputPaths.jsonPath,
    markdownReportPath: outputPaths.markdownPath,
    report,
    exitCode: Number(suiteRun?.exitCode || 0),
    help: false,
  };
}

function runAuditTriage(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const preliminaryArgs = parseArgs(argv, ROOT);
  const rootDir = path.resolve(options.rootDir || preliminaryArgs.repoRoot || ROOT);
  const args = rootDir === ROOT && !options.rootDir ? preliminaryArgs : parseArgs(argv, rootDir);
  args.changedFiles = resolveChangedFiles(rootDir, args);
  if (args.help) {
    printUsage();
    return { help: true, exitCode: 0 };
  }
  if (typeof options.runAuditSuiteImpl === 'function') {
    return runAuditTriageCompatibility(rootDir, args, options.runAuditSuiteImpl);
  }
  const selected = selectAudits(args);
  const featureSelection = resolveFeatureSelection(args);
  const featureName = featureSelection.featureName;
  const workDir = deriveWorkDir(rootDir, args);
  const runAuditImpl = typeof options.runAuditImpl === 'function' ? options.runAuditImpl : runAudit;
  fs.mkdirSync(workDir, { recursive: true });
  const runs = [];
  const findings = [];

  for (const auditId of selected) {
    const run = runAuditImpl(rootDir, workDir, auditId, args, featureName);
    runs.push(run);
    if (run.payload) findings.push(...normalizeFindings(auditId, run.payload));
    if (args.failFast && !run.skipped && run.exitCode !== 0) break;
  }

  const queue = buildQueue(findings);
  const runFailures = collectRunFailures(runs);
  const exitCode = determineExitCode(queue, runFailures);
  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'audit-triage-orchestrator',
    title: 'Audit Triage Summary',
    output: args.output,
    options: args,
    findings: queue,
    manualReviewQueue: queue.filter((item) => item.queueLabel !== 'follow-up'),
    notes: [
      'This orchestrator runs the selected audit skills, normalizes their findings, and produces a blocker-ordered fix queue.',
      'Owner routing prefers the finding file path when available, then falls back to the audit family owner.',
      'Use --changed-files or --changed-files-file to keep the queue focused on an actual patch set.',
    ],
    extraJson: {
      filesScanned: sumFilesScanned(runs),
      runs,
      queue,
      selectedAudits: selected,
      inferredFeature: featureName,
      featureSelection,
      repoSummary: getRepoSummary(rootDir),
      workDir: relativeToRoot(rootDir, workDir),
      runFailures,
    },
    extraMarkdownSections: [[...renderMarkdown(queue, runs, args.output, featureName).trim().split('\n')]],
  });

  const mdPath = written.markdownPath;
  fs.writeFileSync(mdPath, renderMarkdown(queue, runs, relativeToRoot(rootDir, written.jsonPath), featureName, {
    featureSource: featureSelection.source,
    workDir: relativeToRoot(rootDir, workDir),
    changedFiles: args.changedFiles,
    runFailures,
  }), 'utf8');
  console.log(`[audit-triage-orchestrator] JSON: ${relativeToRoot(rootDir, written.jsonPath)}`);
  console.log(`[audit-triage-orchestrator] Markdown: ${relativeToRoot(rootDir, mdPath)}`);
  return {
    ...written.payload,
    outputPath: written.jsonPath,
    markdownReportPath: mdPath,
    report: {
      summary: {
        issueCount: queue.length,
      },
      fixQueue: queue,
    },
    exitCode,
    jsonPath: written.jsonPath,
    markdownPath: mdPath,
    help: false,
  };
}

function main() {
  const result = runAuditTriage();
  process.exit(result.exitCode || 0);
}

module.exports = {
  classifyBucket,
  parseArgs,
  resolveFeatureSelection,
  runAuditTriage,
};

if (require.main === module) {
  main();
}
