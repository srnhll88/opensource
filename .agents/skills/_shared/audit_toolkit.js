#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const REPORT_VERSION = '2.5.0';
const SUITE_CONTRACT_VERSION = '2026-04-v8';
const { summarizeRepo } = require('./repo_context');
const { applyGovernedSuppressions, fingerprintFinding, loadGovernedSuppressions, normalizeExtraValue } = require('./suppressions');

const DEFAULT_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.json', '.sql', '.yml', '.yaml']);
const IGNORED_DIR_NAMES = new Set([
  'node_modules',
  '.git',
  '.expo',
  '.next',
  '.turbo',
  'dist',
  'build',
  'coverage',
  '.tmp',
  'Pods',
]);

function normalizeSlashes(value) {
  return String(value || '').replace(/\\/g, '/');
}

function relativeToRoot(rootDir, filePath) {
  return normalizeSlashes(path.relative(rootDir, filePath));
}

function ensureDirForFile(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function pathExists(targetPath) {
  try {
    fs.accessSync(targetPath);
    return true;
  } catch (_error) {
    return false;
  }
}

function parseCsv(value) {
  return String(value || '')
    .split(',')
    .map((part) => normalizeSlashes(part).replace(/^\.\//, '').replace(/^\//, '').trim())
    .filter(Boolean);
}

function unique(items) {
  return Array.from(new Set((items || []).filter(Boolean)));
}

function parseBoolean(value, defaultValue = false) {
  if (value === undefined || value === null || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return defaultValue;
}

function resolveFeatureDir(rootDir, featureOrDir) {
  const value = normalizeSlashes(featureOrDir).replace(/^\.\//, '').trim();
  if (!value) return '';
  const candidates = [];
  if (/^(?:features|auth|shared|games|notifications|services|database)\//.test(value)) {
    candidates.push(path.join(rootDir, value));
  }
  candidates.push(path.join(rootDir, 'features', value));
  candidates.push(path.join(rootDir, value));
  for (const candidate of candidates) {
    if (pathExists(candidate) && fs.statSync(candidate).isDirectory()) {
      return candidate;
    }
  }
  return '';
}

function readListFile(filePath) {
  const source = readText(filePath);
  if (!source) return [];
  return source
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
}

function parseCommonArgs(argv, defaults = {}) {
  let dirsExplicit = false;
  const args = {
    dirs: Array.isArray(defaults.dirs) ? [...defaults.dirs] : [],
    output: defaults.output || '.tmp/audit.json',
    failOn: defaults.failOn || 'error',
    includeTests: Boolean(defaults.includeTests),
    help: false,
    feature: '',
    extras: {},
    raw: Array.isArray(argv) ? [...argv] : [],
    changedFiles: [],
    changedFilesFile: '',
    repoRoot: defaults.rootDir || process.cwd(),
  };

  const rawArgs = Array.isArray(argv) ? argv : [];
  for (let index = 0; index < rawArgs.length; index += 1) {
    const raw = rawArgs[index];
    if (raw === '--help' || raw === '-h') {
      args.help = true;
      continue;
    }
    if (raw === '--include-tests') {
      args.includeTests = true;
      continue;
    }
    if (raw === '--exclude-tests') {
      args.includeTests = false;
      continue;
    }
    if (raw === '--feature' && rawArgs[index + 1]) {
      args.feature = rawArgs[index + 1];
      index += 1;
      continue;
    }
    if (raw.startsWith('--feature=')) {
      args.feature = raw.slice('--feature='.length);
      continue;
    }
    if (raw === '--dirs' && rawArgs[index + 1]) {
      args.dirs = parseCsv(rawArgs[index + 1]);
      dirsExplicit = true;
      index += 1;
      continue;
    }
    if (raw.startsWith('--dirs=')) {
      args.dirs = parseCsv(raw.slice('--dirs='.length));
      dirsExplicit = true;
      continue;
    }
    if (raw === '--output' && rawArgs[index + 1]) {
      args.output = rawArgs[index + 1];
      index += 1;
      continue;
    }
    if (raw.startsWith('--output=')) {
      args.output = raw.slice('--output='.length);
      continue;
    }
    if (raw === '--fail-on' && rawArgs[index + 1]) {
      args.failOn = rawArgs[index + 1];
      index += 1;
      continue;
    }
    if (raw.startsWith('--fail-on=')) {
      args.failOn = raw.slice('--fail-on='.length);
      continue;
    }
    if (raw === '--changed-files' && rawArgs[index + 1]) {
      args.changedFiles = parseCsv(rawArgs[index + 1]);
      index += 1;
      continue;
    }
    if (raw.startsWith('--changed-files=')) {
      args.changedFiles = parseCsv(raw.slice('--changed-files='.length));
      continue;
    }
    if (raw === '--changed-files-file' && rawArgs[index + 1]) {
      args.changedFilesFile = rawArgs[index + 1];
      index += 1;
      continue;
    }
    if (raw.startsWith('--changed-files-file=')) {
      args.changedFilesFile = raw.slice('--changed-files-file='.length);
      continue;
    }
    if (raw === '--root' && rawArgs[index + 1]) {
      args.repoRoot = path.resolve(rawArgs[index + 1]);
      index += 1;
      continue;
    }
    if (raw.startsWith('--root=')) {
      args.repoRoot = path.resolve(raw.slice('--root='.length));
      continue;
    }
    const flagMatch = raw.match(/^--([a-z0-9-]+)=(.*)$/i);
    if (flagMatch) {
      args.extras[flagMatch[1]] = flagMatch[2];
      continue;
    }
    if (raw.startsWith('--')) {
      const extraKey = raw.slice(2);
      const nextValue = rawArgs[index + 1];
      if (nextValue && !String(nextValue).startsWith('--')) {
        args.extras[extraKey] = nextValue;
        index += 1;
      } else {
        args.extras[extraKey] = true;
      }
    }
  }

  const rootDir = defaults.rootDir || args.repoRoot || process.cwd();
  if (args.feature && !dirsExplicit) {
    const resolvedFeatureDir = resolveFeatureDir(rootDir, args.feature);
    if (resolvedFeatureDir) {
      args.dirs = [relativeToRoot(rootDir, resolvedFeatureDir)];
    }
  }

  return args;
}

function parseCommonArgsWithRoot(argv, defaults = {}, explicitRootDir = '') {
  const seedRoot = path.resolve(explicitRootDir || defaults.rootDir || process.cwd());
  const preliminaryArgs = parseCommonArgs(argv, {
    ...defaults,
    rootDir: seedRoot,
  });
  const resolvedRoot = path.resolve(explicitRootDir || preliminaryArgs.repoRoot || seedRoot);
  if (resolvedRoot === seedRoot && !explicitRootDir) {
    return {
      rootDir: resolvedRoot,
      args: preliminaryArgs,
    };
  }
  return {
    rootDir: resolvedRoot,
    args: parseCommonArgs(argv, {
      ...defaults,
      rootDir: resolvedRoot,
    }),
  };
}

function buildSidecarPaths(rootDir, outputArg, defaultJsonPath = '.tmp/audit.json') {
  const requested = String(outputArg || defaultJsonPath || '.tmp/audit.json').trim();
  const resolved = path.resolve(rootDir, requested);
  const extension = path.extname(resolved).toLowerCase();
  if (extension === '.json') {
    const basePath = resolved.slice(0, -extension.length);
    return {
      jsonPath: resolved,
      markdownPath: `${basePath}.md`,
      sarifPath: `${basePath}.sarif`,
      requestedAsBase: false,
    };
  }
  const basePath = extension ? resolved.slice(0, -extension.length) : resolved;
  return {
    jsonPath: `${basePath}.json`,
    markdownPath: `${basePath}.md`,
    sarifPath: `${basePath}.sarif`,
    requestedAsBase: true,
  };
}

function isTestFile(relativePath) {
  const rel = normalizeSlashes(relativePath);
  return /(?:^|\/)__tests__(?:\/|$)/i.test(rel) || /\.(?:test|spec)\.[jt]sx?$/i.test(rel);
}

function shouldSkipDir(entryName, relativeDir) {
  if (IGNORED_DIR_NAMES.has(entryName)) return true;
  const rel = normalizeSlashes(relativeDir);
  if (/^(?:android\/build|android\/app\/build|ios\/Pods|server\/node_modules)(?:\/|$)/i.test(rel)) return true;
  return false;
}

function collectFiles(rootDir, dirs, options = {}) {
  const includeTests = Boolean(options.includeTests);
  const extensions = options.extensions instanceof Set ? options.extensions : DEFAULT_EXTENSIONS;
  const discovered = [];
  const queue = [];
  const seenDirs = new Set();
  const normalizedDirs = unique((dirs || []).map((dir) => normalizeSlashes(dir).replace(/^\.\//, '')));

  for (const dir of normalizedDirs) {
    const absolute = path.resolve(rootDir, dir);
    if (!pathExists(absolute)) continue;
    const stats = fs.statSync(absolute);
    if (stats.isFile()) {
      const relative = normalizeSlashes(path.relative(rootDir, absolute));
      if (!extensions.has(path.extname(absolute).toLowerCase())) continue;
      if (!includeTests && isTestFile(relative)) continue;
      discovered.push(absolute);
      continue;
    }
    if (!stats.isDirectory()) continue;
    queue.push({ absolute, relative: normalizeSlashes(path.relative(rootDir, absolute)) || '.' });
  }

  while (queue.length > 0) {
    const current = queue.pop();
    if (seenDirs.has(current.absolute)) continue;
    seenDirs.add(current.absolute);

    const entries = fs.readdirSync(current.absolute, { withFileTypes: true });
    for (const entry of entries) {
      const absolute = path.join(current.absolute, entry.name);
      const relative = normalizeSlashes(path.relative(rootDir, absolute));
      if (entry.isDirectory()) {
        if (shouldSkipDir(entry.name, relative)) continue;
        queue.push({ absolute, relative });
        continue;
      }
      if (!entry.isFile()) continue;
      if (!extensions.has(path.extname(entry.name).toLowerCase())) continue;
      if (!includeTests && isTestFile(relative)) continue;
      discovered.push(absolute);
    }
  }

  return discovered.sort((left, right) => left.localeCompare(right));
}

function readText(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (_error) {
    return '';
  }
}

function loadJson(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (_error) {
    return fallback;
  }
}

function lineOfIndex(text, index) {
  if (!Number.isFinite(index) || index <= 0) return 1;
  return text.slice(0, index).split(/\r?\n/).length;
}

function flattenJson(input, prefix = '', output = {}) {
  if (Array.isArray(input)) {
    input.forEach((value, index) => {
      flattenJson(value, prefix ? `${prefix}.${index}` : String(index), output);
    });
    return output;
  }
  if (input && typeof input === 'object') {
    Object.entries(input).forEach(([key, value]) => {
      flattenJson(value, prefix ? `${prefix}.${key}` : key, output);
    });
    return output;
  }
  output[prefix] = input;
  return output;
}

function bucketForSeverity(severity) {
  const value = String(severity || 'info').toLowerCase();
  if (['critical', 'high', 'error'].includes(value)) return 'error';
  if (['medium', 'warn', 'warning'].includes(value)) return 'warn';
  return 'info';
}

function summarizeFindings(findings, filesScanned = 0) {
  const summary = {
    filesScanned,
    violationCount: Array.isArray(findings) ? findings.length : 0,
    errorCount: 0,
    warnCount: 0,
    infoCount: 0,
    severityCounts: {},
    byRule: {},
  };

  for (const finding of findings || []) {
    const severity = String(finding.severity || 'info').toLowerCase();
    const bucket = bucketForSeverity(severity);
    summary.severityCounts[severity] = (summary.severityCounts[severity] || 0) + 1;
    if (bucket === 'error') summary.errorCount += 1;
    if (bucket === 'warn') summary.warnCount += 1;
    if (bucket === 'info') summary.infoCount += 1;
    const ruleId = String(finding.ruleId || 'UNSPECIFIED');
    if (!summary.byRule[ruleId]) {
      summary.byRule[ruleId] = { count: 0, severity };
    }
    summary.byRule[ruleId].count += 1;
  }

  return summary;
}

function shouldFail(summary, failOn = 'error') {
  const normalized = String(failOn || 'error').toLowerCase();
  if (normalized === 'none') return false;
  if (normalized === 'warn') return (summary.errorCount || 0) > 0 || (summary.warnCount || 0) > 0;
  return (summary.errorCount || 0) > 0;
}

function sortFindings(findings) {
  const order = { critical: 0, high: 1, error: 2, medium: 3, warn: 4, warning: 5, low: 6, info: 7 };
  return [...(findings || [])].sort((left, right) => {
    const leftRank = order[String(left.severity || 'info').toLowerCase()] ?? 99;
    const rightRank = order[String(right.severity || 'info').toLowerCase()] ?? 99;
    return (
      leftRank - rightRank ||
      String(left.file || '').localeCompare(String(right.file || '')) ||
      Number(left.line || 0) - Number(right.line || 0) ||
      String(left.ruleId || '').localeCompare(String(right.ruleId || ''))
    );
  });
}

function buildSarif(auditId, title, findings, generatedAt) {
  const results = sortFindings(findings).map((finding) => ({
    ruleId: finding.ruleId || 'UNSPECIFIED',
    level: bucketForSeverity(finding.severity) === 'error' ? 'error' : bucketForSeverity(finding.severity) === 'warn' ? 'warning' : 'note',
    message: { text: finding.message || 'Audit finding.' },
    locations: finding.file
      ? [
          {
            physicalLocation: {
              artifactLocation: {
                uri: normalizeSlashes(finding.file),
              },
              region: {
                startLine: Number(finding.line || 1),
              },
            },
          },
        ]
      : [],
    properties: {
      severity: finding.severity || 'info',
      category: finding.category || '',
      confidence: finding.confidence || '',
      remediation: finding.remediation || '',
      evidence: finding.evidence || '',
      generatedAt,
    },
  }));

  return {
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: auditId,
            informationUri: `.agents/skills/${auditId}/SKILL.md`,
            rules: unique((findings || []).map((finding) => finding.ruleId).filter(Boolean)).map((ruleId) => ({
              id: ruleId,
              shortDescription: { text: ruleId },
            })),
          },
        },
        results,
      },
    ],
  };
}

function renderMarkdown(title, payload, notes = [], extraSections = []) {
  const lines = [];
  lines.push(`# ${title}`);
  lines.push('');
  lines.push(`- Generated: ${payload.generatedAt}`);
  lines.push(`- Audit: ${payload.audit}`);
  lines.push(`- Report version: ${payload.reportVersion || 'n/a'}`);
  lines.push(`- Files scanned: ${payload.summary.filesScanned}`);
  lines.push(`- Findings: ${payload.summary.violationCount}`);
  lines.push(`- Errors: ${payload.summary.errorCount}`);
  lines.push(`- Warnings: ${payload.summary.warnCount}`);
  lines.push(`- Info: ${payload.summary.infoCount}`);
  if (payload.options && Array.isArray(payload.options.dirs)) {
    lines.push(`- Scope: ${payload.options.dirs.join(', ')}`);
  }
  if (Array.isArray(payload.options?.changedFiles) && payload.options.changedFiles.length > 0) {
    lines.push(`- Changed files filter: ${payload.options.changedFiles.join(', ')}`);
  }
  if (payload.suppressionSummary?.path) {
    lines.push(`- Suppression ledger: ${payload.suppressionSummary.path}`);
    lines.push(`- Suppressed findings: ${payload.suppressionSummary.suppressedCount || 0}`);
    lines.push(`- Suppression governance issues: ${payload.suppressionSummary.issueCount || 0}`);
  }
  if (payload.fixPlanPath) {
    lines.push(`- Fix plan: ${payload.fixPlanPath}`);
  }
  lines.push('');

  if (notes.length > 0) {
    lines.push('## Notes');
    lines.push('');
    for (const note of notes) {
      lines.push(`- ${note}`);
    }
  }

  if (payload.suppressionSummary?.path) {
    lines.push('');
    lines.push('## Suppression Governance');
    lines.push('');
    lines.push(`- Strict mode: ${payload.suppressionSummary.strict ? 'yes' : 'no'}`);
    lines.push(`- Active entries: ${payload.suppressionSummary.entryCount || 0}`);
    lines.push(`- Suppressed findings: ${payload.suppressionSummary.suppressedCount || 0}`);
    lines.push(`- Governance issues: ${payload.suppressionSummary.issueCount || 0}`);
    if ((payload.suppressionSummary.issues || []).length > 0) {
      for (const issue of (payload.suppressionSummary.issues || []).slice(0, 25)) {
        lines.push(`- [${issue.severity || 'error'}] [${issue.code}] ${issue.message}`);
      }
      if ((payload.suppressionSummary.issues || []).length > 25) {
        lines.push(`- ... ${payload.suppressionSummary.issues.length - 25} more suppression governance issues in JSON.`);
      }
    }
  }

  const rules = Object.entries(payload.summary.byRule || {})
    .map(([ruleId, info]) => ({ ruleId, ...info }))
    .sort((left, right) => right.count - left.count || left.ruleId.localeCompare(right.ruleId));
  if (rules.length > 0) {
    lines.push('');
    lines.push('## Top Rules');
    lines.push('');
    lines.push('| Rule | Severity | Count |');
    lines.push('|---|---|---:|');
    for (const rule of rules.slice(0, 20)) {
      lines.push(`| ${rule.ruleId} | ${rule.severity} | ${rule.count} |`);
    }
  }

  const findingsByBucket = {
    error: [],
    warn: [],
    info: [],
  };
  for (const finding of sortFindings(payload.findings || [])) {
    findingsByBucket[bucketForSeverity(finding.severity)].push(finding);
  }
  const orderedBuckets = [
    ['error', 'Errors'],
    ['warn', 'Warnings'],
    ['info', 'Info'],
  ];
  for (const [bucket, label] of orderedBuckets) {
    const bucketFindings = findingsByBucket[bucket];
    if (bucketFindings.length === 0) continue;
    lines.push('');
    lines.push(`## ${label} (${bucketFindings.length})`);
    lines.push('');
    for (const finding of bucketFindings.slice(0, 250)) {
      lines.push(`- [${finding.severity}] [${finding.ruleId}] ${finding.message}`);
      if (finding.file) lines.push(`  - File: ${finding.file}:${finding.line || 1}`);
      if (finding.category) lines.push(`  - Category: ${finding.category}`);
      if (finding.evidence) lines.push('  - Evidence: `' + String(finding.evidence).slice(0, 240) + '`');
      if (finding.confidence) lines.push(`  - Confidence: ${finding.confidence}`);
      if (finding.remediation) lines.push(`  - Remediation: ${finding.remediation}`);
      if (finding.owner) lines.push(`  - Owner: ${finding.owner}`);
      if (finding.fix?.description) lines.push(`  - Fix strategy: ${finding.fix.description}`);
    }
    if (bucketFindings.length > 250) {
      lines.push(`- ... ${bucketFindings.length - 250} more ${bucket} findings in the JSON report.`);
    }
  }

  if ((payload.suppressedFindings || []).length > 0) {
    lines.push('');
    lines.push(`## Suppressed Findings (${payload.suppressedFindings.length})`);
    lines.push('');
    for (const finding of (payload.suppressedFindings || []).slice(0, 50)) {
      lines.push(`- [${finding.severity}] [${finding.ruleId}] ${finding.message}`);
      if (finding.file) lines.push(`  - File: ${finding.file}:${finding.line || 1}`);
      if (finding.suppressedBy?.owner) lines.push(`  - Owner: ${finding.suppressedBy.owner}`);
      if (finding.suppressedBy?.reason) lines.push(`  - Reason: ${finding.suppressedBy.reason}`);
      if (finding.suppressedBy?.expiresAt) lines.push(`  - Expires: ${finding.suppressedBy.expiresAt}`);
    }
    if ((payload.suppressedFindings || []).length > 50) {
      lines.push(`- ... ${payload.suppressedFindings.length - 50} more suppressed findings in JSON.`);
    }
  }

  if ((payload.suggestedFixes || []).length > 0) {
    lines.push('');
    lines.push(`## Suggested Fixes (${payload.suggestedFixes.length})`);
    lines.push('');
    for (const fix of (payload.suggestedFixes || []).slice(0, 50)) {
      lines.push(`- [${fix.automationLevel || 'manual-review'}] [${fix.ruleId}] ${fix.description}`);
      if (fix.file) lines.push(`  - File: ${fix.file}:${fix.line || 1}`);
      if (fix.replacement) lines.push('  - Replacement: `' + String(fix.replacement).slice(0, 160) + '`');
      if (fix.search) lines.push('  - Search: `' + String(fix.search).slice(0, 160) + '`');
    }
    if ((payload.suggestedFixes || []).length > 50) {
      lines.push(`- ... ${payload.suggestedFixes.length - 50} more suggested fixes in JSON.`);
    }
    if ((payload.fixConflicts || []).length > 0) {
      lines.push('');
      lines.push(`### Fix Conflict Resolution (${payload.fixConflicts.length})`);
      lines.push('');
      for (const conflict of (payload.fixConflicts || []).slice(0, 20)) {
        lines.push('- [' + String(conflict.keptRuleId) + '] kept replacement `' + String(conflict.keptReplacement).slice(0, 120) + '` over [' + String(conflict.droppedRuleId) + '] `' + String(conflict.droppedReplacement).slice(0, 120) + '`');
        if (conflict.file) lines.push(`  - File: ${conflict.file}:${conflict.line || 1}`);
        if (conflict.search) lines.push('  - Search: `' + String(conflict.search).slice(0, 160) + '`');
      }
      if ((payload.fixConflicts || []).length > 20) {
        lines.push(`- ... ${payload.fixConflicts.length - 20} more fix conflicts in JSON.`);
      }
    }
  }

  for (const section of extraSections || []) {
    lines.push('');
    lines.push(...section);
  }

  return `${lines.join('\n')}\n`;
}

function normalizeFix(finding) {
  if (!finding || !finding.fix) return null;
  const raw = finding.fix;
  const normalized = typeof raw === 'string'
    ? { description: raw, automationLevel: 'manual-review' }
    : {
        description: raw.description || raw.message || raw.summary || '',
        automationLevel: raw.automationLevel || (raw.safe ? 'safe' : 'manual-review'),
        kind: raw.kind || 'suggestion',
        search: raw.search || raw.match || '',
        replacement: raw.replacement || raw.replace || '',
        edits: Array.isArray(raw.edits) ? raw.edits : [],
      };
  if (!normalized.description) return null;
  return {
    fingerprint: fingerprintFinding(finding),
    ruleId: finding.ruleId || 'UNSPECIFIED',
    severity: finding.severity || 'info',
    file: finding.file || '',
    line: Number(finding.line || 1),
    description: normalized.description,
    automationLevel: normalized.automationLevel,
    kind: normalized.kind,
    search: normalized.search,
    replacement: normalized.replacement,
    edits: normalized.edits,
  };
}

function rankSeverityForFix(severity) {
  const table = { critical: 0, high: 1, error: 2, medium: 3, warn: 4, warning: 5, low: 6, info: 7 };
  return table[String(severity || '').toLowerCase()] ?? 99;
}

function rankAutomationLevel(level) {
  const table = { safe: 0, assisted: 1, manual: 2, 'manual-review': 3 };
  return table[String(level || '').toLowerCase()] ?? 4;
}

function comparePreferredFix(left, right) {
  const severityDelta = rankSeverityForFix(left.severity) - rankSeverityForFix(right.severity);
  if (severityDelta !== 0) return severityDelta;
  const automationDelta = rankAutomationLevel(left.automationLevel) - rankAutomationLevel(right.automationLevel);
  if (automationDelta !== 0) return automationDelta;
  const lineDelta = Number(left.line || 0) - Number(right.line || 0);
  if (lineDelta !== 0) return lineDelta;
  return String(left.ruleId || '').localeCompare(String(right.ruleId || ''));
}

function buildFixConflictKey(fix) {
  if (!fix || !fix.file || !fix.search || !fix.kind) return '';
  return [fix.file, Number(fix.line || 1), fix.kind, fix.search].join('|');
}

function collectSuggestedFixes(findings) {
  const normalized = unique((findings || [])
    .map((finding) => normalizeFix(finding))
    .filter(Boolean)
    .map((item) => JSON.stringify(item)))
    .map((item) => JSON.parse(item));
  const fixes = [];
  const replaceTextByKey = new Map();
  const conflicts = [];

  for (const fix of normalized) {
    const conflictKey = buildFixConflictKey(fix);
    if (!conflictKey || fix.kind !== 'replace-text') {
      fixes.push(fix);
      continue;
    }

    const existing = replaceTextByKey.get(conflictKey);
    if (!existing) {
      replaceTextByKey.set(conflictKey, fix);
      continue;
    }

    if (existing.replacement === fix.replacement) {
      const preferred = comparePreferredFix(existing, fix) <= 0 ? existing : fix;
      replaceTextByKey.set(conflictKey, preferred);
      continue;
    }

    const preferred = comparePreferredFix(existing, fix) <= 0 ? existing : fix;
    const dropped = preferred === existing ? fix : existing;
    replaceTextByKey.set(conflictKey, preferred);
    conflicts.push({
      file: preferred.file,
      line: preferred.line,
      kind: preferred.kind,
      search: preferred.search,
      keptRuleId: preferred.ruleId,
      keptReplacement: preferred.replacement,
      droppedRuleId: dropped.ruleId,
      droppedReplacement: dropped.replacement,
      resolution: 'kept preferred fix by severity/automation priority',
    });
  }

  return {
    fixes: fixes.concat(Array.from(replaceTextByKey.values())).sort((left, right) => String(left.file || '').localeCompare(String(right.file || '')) || Number(left.line || 0) - Number(right.line || 0) || String(left.ruleId || '').localeCompare(String(right.ruleId || ''))),
    conflicts,
  };
}

function resolveRequestedFixPlanPath(rootDir, jsonPath, options = {}) {
  const raw = normalizeExtraValue(options, 'emit-fix-plan', 'fix-plan', 'emitFixPlan');
  if (raw === undefined || raw === null || raw === false || raw === 'false' || raw === '0') return '';
  if (raw === true || raw === '') {
    return jsonPath.replace(/\.json$/i, '.fixes.json');
  }
  return path.resolve(rootDir, String(raw));
}

function writeSuppressionLedgerIfRequested(rootDir, suppressionState, suppressionApplication) {
  if (!suppressionState.ledgerOut) return '';
  ensureDirForFile(suppressionState.ledgerOut);
  const payload = {
    generatedAt: new Date().toISOString(),
    path: suppressionState.suppressionPath ? relativeToRoot(rootDir, suppressionState.suppressionPath) : '',
    strict: Boolean(suppressionState.strict),
    entryCount: (suppressionState.entries || []).length,
    issueCount: (suppressionState.issues || []).length,
    suppressedCount: (suppressionApplication.suppressedFindings || []).length,
    issues: suppressionState.issues || [],
    entries: suppressionState.entries || [],
    matches: suppressionApplication.matches || [],
  };
  fs.writeFileSync(suppressionState.ledgerOut, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return suppressionState.ledgerOut;
}

function writeFixPlanIfRequested(rootDir, jsonPath, options, payload) {
  const fixPlanPath = resolveRequestedFixPlanPath(rootDir, jsonPath, options);
  if (!fixPlanPath || !(payload.suggestedFixes || []).length) return '';
  ensureDirForFile(fixPlanPath);
  const fixPlan = {
    generatedAt: payload.generatedAt,
    audit: payload.audit,
    reportVersion: payload.reportVersion,
    filesScanned: payload.summary?.filesScanned || 0,
    findingCount: payload.summary?.violationCount || 0,
    fixCount: payload.suggestedFixes.length,
    conflictCount: (payload.fixConflicts || []).length,
    fixes: payload.suggestedFixes,
    conflicts: payload.fixConflicts || [],
  };
  fs.writeFileSync(fixPlanPath, `${JSON.stringify(fixPlan, null, 2)}\n`, 'utf8');
  return fixPlanPath;
}

function buildDocumentationPaths(rootDir, auditId) {
  const candidates = {
    readme: `.agents/skills/${auditId}/README.md`,
    skill: `.agents/skills/${auditId}/SKILL.md`,
    skillContract: `.agents/skills/${auditId}/references/skill-contract.json`,
    operatingPlaybook: `.agents/skills/${auditId}/references/operating-playbook.md`,
    commandCatalog: '.agents/skills/COMMAND_CATALOG.json',
    skillContractIndex: '.agents/skills/SKILL_CONTRACT_INDEX.json',
    suiteManifest: '.agents/skills/SUITE_MANIFEST.json',
    repoHotspots: '.agents/skills/REPO_HOTSPOTS_BY_SKILL.md',
  };
  const output = {};
  Object.entries(candidates).forEach(([key, relPath]) => {
    if (pathExists(path.join(rootDir, relPath))) output[key] = relPath;
  });
  return output;
}

function buildRecommendedReadOrder(rootDir, auditId) {
  const docs = buildDocumentationPaths(rootDir, auditId);
  return [docs.readme, docs.skill, docs.skillContract, docs.operatingPlaybook, docs.commandCatalog, docs.skillContractIndex, docs.repoHotspots].filter(Boolean);
}

function buildRepoSignals(rootDir) {
  const summary = getRepoSummary(rootDir);
  return {
    hasDesignSystemV2: Boolean(summary.hasDesignSystemV2),
    hasSharedTemplates: Boolean(summary.hasSharedTemplates),
    hasPowerSync: Boolean(summary.hasPowerSync),
    hasSupabase: Boolean(summary.hasSupabase),
    featureCount: Number(summary.featureCount || 0),
  };
}

function writeAuditArtifacts({ rootDir, auditId, title, output, options, findings, manualReviewQueue = [], notes = [], extraJson = {}, extraMarkdownSections = [] }) {
  const generatedAt = new Date().toISOString();
  const { jsonPath, markdownPath, sarifPath } = buildSidecarPaths(rootDir, output, `.tmp/${auditId}.json`);
  const suppressionState = loadGovernedSuppressions(rootDir, auditId, options || {});
  const suppressionApplication = applyGovernedSuppressions(auditId, findings || [], suppressionState);
  const activeFindings = sortFindings(suppressionApplication.activeFindings || []);
  const suppressedFindings = sortFindings(suppressionApplication.suppressedFindings || []);
  const suppressedFingerprints = new Set(suppressedFindings.map((finding) => fingerprintFinding(finding)));
  const filteredManualReviewQueue = (manualReviewQueue || []).filter((finding) => !suppressedFingerprints.has(fingerprintFinding(finding)));
  const summary = summarizeFindings(activeFindings, Number(extraJson.filesScanned || 0));
  const fixAnalysis = collectSuggestedFixes(activeFindings);
  const suggestedFixes = fixAnalysis.fixes || [];
  const documentationPaths = buildDocumentationPaths(rootDir, auditId);
  const payload = {
    reportVersion: REPORT_VERSION,
    suiteContractVersion: SUITE_CONTRACT_VERSION,
    skillId: auditId,
    audit: auditId,
    generatedAt,
    options: {
      ...(options || {}),
      dirs: Array.isArray(options?.dirs) ? options.dirs : [],
      changedFiles: Array.isArray(options?.changedFiles) ? options.changedFiles : [],
    },
    summary,
    findings: activeFindings,
    suppressedFindings,
    suggestedFixes,
    fixConflicts: fixAnalysis.conflicts || [],
    manualReviewQueue: filteredManualReviewQueue,
    documentationPaths,
    recommendedReadOrder: buildRecommendedReadOrder(rootDir, auditId),
    repoSignals: buildRepoSignals(rootDir),
    suppressionSummary: {
      path: suppressionState.suppressionPath ? relativeToRoot(rootDir, suppressionState.suppressionPath) : '',
      strict: Boolean(suppressionState.strict),
      entryCount: (suppressionState.entries || []).length,
      issueCount: (suppressionState.issues || []).length,
      suppressedCount: suppressedFindings.length,
      issues: suppressionState.issues || [],
    },
    ...extraJson,
  };

  ensureDirForFile(jsonPath);
  payload.artifactPaths = {
    json: relativeToRoot(rootDir, jsonPath),
    markdown: relativeToRoot(rootDir, markdownPath),
    sarif: relativeToRoot(rootDir, sarifPath),
  };
  fs.writeFileSync(jsonPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  fs.writeFileSync(markdownPath, renderMarkdown(title, payload, notes, extraMarkdownSections), 'utf8');
  fs.writeFileSync(sarifPath, `${JSON.stringify(buildSarif(auditId, title, payload.findings, generatedAt), null, 2)}\n`, 'utf8');
  const suppressionLedgerPath = writeSuppressionLedgerIfRequested(rootDir, suppressionState, suppressionApplication);
  const fixPlanPath = writeFixPlanIfRequested(rootDir, jsonPath, options || {}, payload);
  if (fixPlanPath) {
    payload.fixPlanPath = relativeToRoot(rootDir, fixPlanPath);
    fs.writeFileSync(jsonPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    fs.writeFileSync(markdownPath, renderMarkdown(title, payload, notes, extraMarkdownSections), 'utf8');
  }
  if (suppressionLedgerPath) {
    payload.suppressionSummary.ledgerOut = relativeToRoot(rootDir, suppressionLedgerPath);
    fs.writeFileSync(jsonPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    fs.writeFileSync(markdownPath, renderMarkdown(title, payload, notes, extraMarkdownSections), 'utf8');
  }

  const suppressionFailure = Boolean(suppressionState.strict && (suppressionState.issues || []).length > 0);
  return {
    jsonPath,
    markdownPath,
    sarifPath,
    payload,
    shouldExitWithFailure: shouldFail(summary, options?.failOn) || suppressionFailure,
  };
}

function printSummary(auditId, payload) {
  const summary = payload.summary || summarizeFindings(payload.findings || []);
  console.log(`[${auditId}] Files scanned: ${summary.filesScanned}`);
  console.log(`[${auditId}] Findings: ${summary.violationCount}`);
  console.log(`[${auditId}] Errors: ${summary.errorCount} | Warnings: ${summary.warnCount} | Info: ${summary.infoCount}`);
}

function inferFeatureFromRelativePath(relativePath) {
  const rel = normalizeSlashes(relativePath);
  const match = rel.match(/^features\/([^/]+)/);
  if (match) return match[1];
  if (rel.startsWith('auth/')) return 'auth';
  if (rel.startsWith('notifications/')) return 'notifications';
  if (rel.startsWith('games/')) return 'games';
  if (rel.startsWith('shared/')) return 'shared';
  return '';
}

function inferSingleFeatureFromPaths(entries) {
  const features = new Set();
  for (const entry of entries || []) {
    const feature = inferFeatureFromRelativePath(entry);
    if (!feature || ['auth', 'notifications', 'games', 'shared'].includes(feature)) continue;
    features.add(feature);
  }
  return features.size === 1 ? Array.from(features)[0] : '';
}

function inferOwnerFromRelativePath(relativePath) {
  const rel = normalizeSlashes(relativePath);
  const feature = inferFeatureFromRelativePath(rel);
  if (feature && !['auth', 'notifications', 'games', 'shared'].includes(feature)) return `feature:${feature}`;
  if (rel.startsWith('design-system-v2/') || rel.startsWith('shared/templates/')) return 'ui-platform';
  if (rel.startsWith('database/') || rel.startsWith('supabase/') || rel.startsWith('server/')) return 'data-platform';
  if (rel.startsWith('auth/')) return 'auth';
  if (rel.startsWith('notifications/')) return 'notifications';
  if (rel.startsWith('shared/')) return 'shared-platform';
  return 'repo';
}

function findFeatureDirectories(rootDir) {
  const featuresDir = path.join(rootDir, 'features');
  if (!pathExists(featuresDir)) return [];
  return fs.readdirSync(featuresDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(featuresDir, entry.name))
    .sort((a, b) => a.localeCompare(b));
}

function normalizePathList(rootDir, entries) {
  return unique((entries || []).map((entry) => {
    if (!entry) return '';
    const value = normalizeSlashes(String(entry).trim());
    if (!value) return '';
    return normalizeSlashes(path.relative(rootDir, path.resolve(rootDir, value)));
  }).filter(Boolean));
}

function resolveChangedFiles(rootDir, argsOrOptions = {}) {
  const rawList = Array.isArray(argsOrOptions.changedFiles) ? argsOrOptions.changedFiles : parseCsv(argsOrOptions.changedFiles || '');
  const fileListPath = argsOrOptions.changedFilesFile ? path.resolve(rootDir, argsOrOptions.changedFilesFile) : '';
  const fromFile = fileListPath && pathExists(fileListPath) ? readListFile(fileListPath) : [];
  return normalizePathList(rootDir, [...rawList, ...fromFile]);
}

function filterFilesByChangedFiles(rootDir, files, changedFiles) {
  const normalizedChanged = normalizePathList(rootDir, changedFiles);
  if (normalizedChanged.length === 0) return files;
  const matchers = normalizedChanged.map((entry) => entry.replace(/^\.\//, '').replace(/\/$/, ''));
  return (files || []).filter((filePath) => {
    const rel = relativeToRoot(rootDir, filePath);
    return matchers.some((entry) => rel === entry || rel.startsWith(`${entry}/`) || entry.startsWith(`${rel}/`));
  });
}

function resolveAuditFiles(rootDir, args, options = {}) {
  const collected = collectFiles(rootDir, args.dirs, options);
  const changedFiles = resolveChangedFiles(rootDir, args);
  return {
    files: filterFilesByChangedFiles(rootDir, collected, changedFiles),
    changedFiles,
  };
}

function getRepoSummary(rootDir) {
  try {
    return summarizeRepo(rootDir);
  } catch (_error) {
    return {
      rootDir,
      hasDesignSystemV2: pathExists(path.join(rootDir, 'design-system-v2')),
      hasSharedTemplates: pathExists(path.join(rootDir, 'shared', 'templates')),
      hasPowerSync: pathExists(path.join(rootDir, 'database', 'powersync.ts')),
      hasSupabase: pathExists(path.join(rootDir, 'supabase')),
      featureCount: findFeatureDirectories(rootDir).length,
      featureNames: findFeatureDirectories(rootDir).map((dir) => path.basename(dir)),
    };
  }
}

module.exports = {
  DEFAULT_EXTENSIONS,
  normalizeSlashes,
  relativeToRoot,
  ensureDirForFile,
  pathExists,
  parseCsv,
  unique,
  parseBoolean,
  resolveFeatureDir,
  parseCommonArgs,
  parseCommonArgsWithRoot,
  buildSidecarPaths,
  isTestFile,
  collectFiles,
  readText,
  loadJson,
  readListFile,
  lineOfIndex,
  flattenJson,
  summarizeFindings,
  shouldFail,
  writeAuditArtifacts,
  printSummary,
  inferFeatureFromRelativePath,
  inferSingleFeatureFromPaths,
  inferOwnerFromRelativePath,
  findFeatureDirectories,
  resolveChangedFiles,
  filterFilesByChangedFiles,
  resolveAuditFiles,
  getRepoSummary,
  buildDocumentationPaths,
  buildRecommendedReadOrder,
  buildRepoSignals,
  REPORT_VERSION,
  SUITE_CONTRACT_VERSION,
};
