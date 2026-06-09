#!/usr/bin/env node
const path = require('path');
const {
  parseCommonArgsWithRoot,
  collectFiles,
  resolveAuditFiles,
  readText,
  lineOfIndex,
  relativeToRoot,
  writeAuditArtifacts,
  printSummary,
  summarizeFindings,
  loadJson,
  parseBoolean,
} = require('../../_shared/audit_toolkit');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
let ACTIVE_ROOT = ROOT;
const DEFAULT_DIRS = ['features', 'auth', 'games', 'notifications', 'shared', 'services', 'design-system-v2', 'database'];
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);
const HEAVY_IMPORT_HINTS = ['lodash', 'moment', 'chart-kit', '@supabase/supabase-js', 'expo-av', 'expo-camera'];

function printUsage() {
  console.log('Usage: node .agents/skills/performance-audit/scripts/run_performance_audit.js [--feature=<name>|--dirs=<csv>] [--output=<path>] [--fail-on=none|warn|error] [--include-tests] [--changed-files=<csv>] [--changed-files-file=<path>] [--strict-lists=true] [--strict-leaks=true] [--strict-async-io=true] [--strict-queries=true] [--baseline=<path>] [--metrics-file=<path>] [--suppressions=<path>] [--strict-suppressions[=true|false]] [--suppression-ledger-out=<path>] [--emit-fix-plan[=<path>]] [--root=<repo-root>]');
}

function add(findings, source, filePath, match, finding) {
  if (isAuditIgnored(source, finding.ruleId)) {
    return;
  }
  findings.push({
    ruleId: finding.ruleId,
    severity: finding.severity,
    category: finding.category,
    file: relativeToRoot(ACTIVE_ROOT, filePath),
    line: lineOfIndex(source, match.index),
    message: finding.message,
    evidence: String(match[0] || '').slice(0, 240),
    confidence: finding.confidence || 'medium',
    remediation: finding.remediation,
    fix: finding.fix || null,
    owner: finding.owner || '',
  });
}

function isAuditIgnored(source, ruleId) {
  const escapedRuleId = String(ruleId || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const ignorePattern = new RegExp(`audit-ignore\\s+${escapedRuleId}\\b`, 'i');
  return ignorePattern.test(source);
}

function scanRegex(source, regex, callback) {
  let match;
  while ((match = regex.exec(source)) !== null) {
    callback(match);
  }
}

function hasNearby(source, index, regex, before = 120, after = 220) {
  const start = Math.max(0, index - before);
  const end = Math.min(source.length, index + after);
  return regex.test(source.slice(start, end));
}

function scanFile(filePath, args, findings) {
  const source = readText(filePath);
  if (!source) return;

  scanRegex(source, /console\.(?:log|debug|info)\s*\(/g, (match) => {
    if (hasNearby(source, match.index, /__DEV__|process\.env\.NODE_ENV|if\s*\(\s*__DEV__\s*\)/, 120, 220)) {
      return;
    }
    add(findings, source, filePath, match, {
      ruleId: 'PERF-LOG-001',
      severity: 'warn',
      category: 'logging',
      message: 'console.log/debug/info detected in app code.',
      remediation: 'Remove noisy console calls from performance-sensitive code paths.',
      confidence: 'high',
    });
  });

  scanRegex(source, /<(?:FlatList|SectionList|FlashList)\b(?![\s\S]{0,260}?keyExtractor=)[\s\S]{0,280}?>/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'PERF-LIST-002',
    severity: args.strictLists ? 'error' : 'warn',
    category: 'lists',
    message: 'Virtualized list appears without keyExtractor.',
    remediation: 'Provide a stable keyExtractor to avoid remount churn and list identity bugs.',
    confidence: 'high',
  }));

  scanRegex(source, /<(?:FlatList|SectionList|FlashList)\b[\s\S]{0,280}?renderItem\s*=\s*{\s*\([^)]*\)\s*=>/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'PERF-LIST-003',
    severity: args.strictLists ? 'error' : 'warn',
    category: 'lists',
    message: 'Inline renderItem closure detected on a list component.',
    remediation: 'Memoize renderItem or move it out of the render path.',
    confidence: 'high',
  }));

  scanRegex(source, /<ScrollView\b[\s\S]{0,220}?\{[^}]*\.map\s*\(/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'PERF-LIST-001',
    severity: args.strictLists ? 'error' : 'warn',
    category: 'lists',
    message: 'ScrollView appears to render a mapped collection without virtualization.',
    remediation: 'Use a virtualized list component for larger collections.',
    confidence: 'medium',
  }));

  scanRegex(source, /key\s*=\s*{\s*index\s*}|keyExtractor\s*=\s*{?\s*\(?\s*item\s*,\s*index\s*\)?\s*=>\s*index/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'PERF-LIST-005',
    severity: args.strictLists ? 'error' : 'warn',
    category: 'lists',
    message: 'Index-based list key detected.',
    remediation: 'Use stable item identifiers for list keys.',
    confidence: 'high',
  }));

  scanRegex(source, /style\s*=\s*{{([\s\S]{0,300}?)}}\s*/g, (match) => {
    const body = match[1] || '';
    const propertyCount = (body.match(/:/g) || []).length;
    if (propertyCount < 3) {
      return;
    }
    const repeatedRenderPattern =
      /(?:\.map\s*\(|renderItem\s*=\s*{|\brender[A-Za-z0-9_$]*\s*=\s*\([^)]*\)\s*=>|<(?:FlatList|SectionList|FlashList)\b)/;
    if (!hasNearby(source, match.index, repeatedRenderPattern, 900, 320)) {
      return;
    }
    add(findings, source, filePath, match, {
      ruleId: 'PERF-INLINE-STYLE-001',
      severity: 'warn',
      category: 'render-path',
      message: 'Inline style object detected in JSX.',
      remediation: 'Move stable style objects to StyleSheet or memoized helpers.',
      confidence: 'high',
    });
  });

  scanRegex(source, /\b(?:onPress|onChange|render[A-Z][A-Za-z]+|keyExtractor)\s*=\s*{\s*\([^)]*\)\s*=>\s*\{/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'PERF-INLINE-001',
    severity: 'warn',
    category: 'render-path',
    message: 'Block-bodied inline callback detected in JSX.',
    remediation: 'Memoize or hoist stable callbacks out of render.',
    confidence: 'medium',
  }));

  scanRegex(source, /await\s+[A-Za-z_$][A-Za-z0-9_$]*\.[A-Za-z_$][A-Za-z0-9_$]*\([^)]*\)/g, (match) => {
    const nearby = source.slice(Math.max(0, match.index - 120), Math.min(source.length, match.index + 220));
    if (/for\s*\(|for\s+const|for\s+let|while\s*\(/.test(nearby)) {
      add(findings, source, filePath, match, {
        ruleId: 'PERF-ASYNC-001',
        severity: args.strictAsyncIo ? 'error' : 'warn',
        category: 'async-io',
        message: 'await detected inside a loop; potential serialized IO hotspot.',
        remediation: 'Batch or parallelize IO where ordering is not required.',
        confidence: 'medium',
      });
    }
  });

  scanRegex(source, /forEach\s*\(\s*async\s*\(/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'PERF-ASYNC-003',
    severity: args.strictAsyncIo ? 'error' : 'warn',
    category: 'async-io',
    message: 'forEach(async ...) detected; unmanaged async fan-out can hide failures and add churn.',
    remediation: 'Use for...of with await or Promise.all with explicit concurrency limits.',
    confidence: 'high',
  }));

  scanRegex(source, /Promise\.all\s*\(\s*([A-Za-z_$][A-Za-z0-9_$]*|[^)]*\.map\s*\()/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'PERF-ASYNC-004',
    severity: args.strictAsyncIo ? 'error' : 'warn',
    category: 'async-io',
    message: 'Potentially unbounded Promise.all fan-out detected.',
    remediation: 'Limit concurrency for large collections or server-heavy workloads.',
    confidence: 'medium',
  }));

  scanRegex(source, /setInterval\s*\([^,]+,\s*(\d{1,3})\s*\)/g, (match) => {
    const interval = Number(match[1]);
    if (interval <= 50) {
      add(findings, source, filePath, match, {
        ruleId: 'PERF-TIMER-001',
        severity: args.strictLeaks ? 'error' : 'warn',
        category: 'timers',
        message: `Very high-frequency interval detected (${interval}ms).`,
        remediation: 'Reduce timer frequency or replace it with event-driven updates.',
        confidence: 'high',
      });
    }
  });

  scanRegex(source, /<Image\b[\s\S]{0,260}?source\s*=\s*{{\s*uri\s*:[\s\S]{0,180}?}}(?![\s\S]{0,120}?(?:width|height))/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'PERF-IMG-001',
    severity: 'warn',
    category: 'images',
    message: 'Remote image appears without explicit size hints.',
    remediation: 'Set explicit width/height or a sized wrapper for remote images.',
    confidence: 'medium',
  }));

  for (const heavyImport of HEAVY_IMPORT_HINTS) {
    const regex = new RegExp(`from\\s*['\"]${heavyImport.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['\"]`, 'g');
    scanRegex(source, regex, (match) => add(findings, source, filePath, match, {
      ruleId: 'PERF-IMPORT-001',
      severity: 'warn',
      category: 'imports',
      message: `Heavy dependency import detected (${heavyImport}).`,
      remediation: 'Confirm this dependency belongs in the render path or lazy-load it when possible.',
      confidence: 'medium',
    }));
  }

  scanRegex(source, /useColorScheme\s*\(/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'PERF-NAV-001',
    severity: 'info',
    category: 'ui-reactivity',
    message: 'Theme/reactivity hook detected; confirm it is memoized appropriately in large render trees.',
    remediation: 'Ensure heavy subtrees are memoized or derived outside hot render paths.',
    confidence: 'low',
  }));

  scanRegex(source, /state\s*=>\s*state\b/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'PERF-STATE-001',
    severity: 'warn',
    category: 'state',
    message: 'Broad state selector detected.',
    remediation: 'Select only the state slices required for the component.',
    confidence: 'high',
  }));

  scanRegex(source, /setState\s*\([^)]*\)/g, (match) => {
    const nearby = source.slice(Math.max(0, match.index - 120), Math.min(source.length, match.index + 220));
    if (/for\s*\(|while\s*\(|\.map\s*\(|forEach\s*\(/.test(nearby)) {
      add(findings, source, filePath, match, {
        ruleId: 'PERF-STATE-002',
        severity: 'warn',
        category: 'state',
        message: 'setState appears inside an iterative context.',
        remediation: 'Batch state updates or accumulate results before a single state write.',
        confidence: 'medium',
      });
    }
  });
}

function buildRuntimeSection(metricsFilePath) {
  if (!metricsFilePath) return { json: {}, markdown: [] };
  const payload = loadJson(path.resolve(ACTIVE_ROOT, metricsFilePath), null);
  if (!payload || typeof payload !== 'object') return { json: {}, markdown: [] };
  const interesting = ['startupMs', 'ttiMs', 'navigationMs', 'frameDropPct', 'memoryMb', 'jsFps', 'uiFps', 'jankPct'];
  const metrics = {};
  for (const key of interesting) {
    const value = payload[key];
    if (typeof value === 'number') metrics[key] = value;
  }
  const markdown = [];
  if (Object.keys(metrics).length > 0) {
    markdown.push('## Runtime Metrics');
    markdown.push('');
    for (const [key, value] of Object.entries(metrics)) {
      markdown.push(`- ${key}: ${value}`);
    }
  }
  return { json: { runtimeMetrics: metrics }, markdown: markdown.length > 0 ? [markdown] : [] };
}

function computeBaselineDiff(currentPayload, baselinePath) {
  if (!baselinePath) return null;
  const baseline = loadJson(path.resolve(ACTIVE_ROOT, baselinePath), null);
  if (!baseline || !baseline.summary) return null;
  return {
    baselinePath,
    violationDelta: (currentPayload.summary?.violationCount || 0) - (baseline.summary?.violationCount || 0),
    errorDelta: (currentPayload.summary?.errorCount || 0) - (baseline.summary?.errorCount || 0),
    warnDelta: (currentPayload.summary?.warnCount || 0) - (baseline.summary?.warnCount || 0),
  };
}

function runSkillPerformanceAudit(options = {}) {
    const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/performance-audit.skill.json',
    failOn: 'none',
  });
  args.strictLists = parseBoolean(args.extras['strict-lists'], false);
  args.strictLeaks = parseBoolean(args.extras['strict-leaks'], false);
  args.strictAsyncIo = parseBoolean(args.extras['strict-async-io'], false);
  args.strictQueries = parseBoolean(args.extras['strict-queries'], false);
  args.baseline = typeof args.extras.baseline === 'string' ? args.extras.baseline : '';
  args.metricsFile = typeof args.extras['metrics-file'] === 'string' ? args.extras['metrics-file'] : '';

  ACTIVE_ROOT = rootDir;

  if (args.help) {
    printUsage();
    return { exitCode: 0, help: true };
  }

  const fileScope = resolveAuditFiles(rootDir, args, { includeTests: args.includeTests, extensions: SOURCE_EXTENSIONS });
  const files = fileScope.files;
  args.changedFiles = fileScope.changedFiles;
  const findings = [];
  files.forEach((filePath) => scanFile(filePath, args, findings));
  const runtimeSection = buildRuntimeSection(args.metricsFile);
  const manualReviewQueue = findings.filter((finding) => finding.severity === 'error' || finding.confidence !== 'high');
  const prewritePayload = { summary: summarizeFindings(findings, files.length) };
  const baselineDiff = computeBaselineDiff(prewritePayload, args.baseline);
  const baselineMarkdown = baselineDiff
    ? [[
        '## Baseline Diff',
        '',
        `- Baseline: ${baselineDiff.baselinePath}`,
        `- Violation delta: ${baselineDiff.violationDelta >= 0 ? '+' : ''}${baselineDiff.violationDelta}`,
        `- Error delta: ${baselineDiff.errorDelta >= 0 ? '+' : ''}${baselineDiff.errorDelta}`,
        `- Warning delta: ${baselineDiff.warnDelta >= 0 ? '+' : ''}${baselineDiff.warnDelta}`,
      ]]
    : [];

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'performance-audit',
    title: 'Performance Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue,
    notes: [
      'This audit checks static render-path, list, timer, import, and async-IO signals.',
      'Baseline and runtime metrics are advisory until backed by representative measurements.',
      'Use --changed-files or --changed-files-file to focus the static scan on files touched by the patch set.',
    ],
    extraJson: { filesScanned: files.length, baselineDiff, ...runtimeSection.json },
    extraMarkdownSections: [...runtimeSection.markdown, ...baselineMarkdown],
  });

  printSummary('performance-audit', written.payload);
  if (baselineDiff) {
    console.log(`[performance-audit] Baseline delta: violations ${baselineDiff.violationDelta >= 0 ? '+' : ''}${baselineDiff.violationDelta}, errors ${baselineDiff.errorDelta >= 0 ? '+' : ''}${baselineDiff.errorDelta}, warnings ${baselineDiff.warnDelta >= 0 ? '+' : ''}${baselineDiff.warnDelta}`);
  }
  console.log(`[performance-audit] JSON: ${relativeToRoot(rootDir, written.jsonPath)}`);
  console.log(`[performance-audit] Markdown: ${relativeToRoot(rootDir, written.markdownPath)}`);
  console.log(`[performance-audit] SARIF: ${relativeToRoot(rootDir, written.sarifPath)}`);

  const shouldFail = written.shouldExitWithFailure || (baselineDiff && baselineDiff.violationDelta > 0 && String(args.failOn || '').toLowerCase() === 'regression');
  return {
    ...written.payload,
    report: written.payload,
    baselineDiff,
    exitCode: shouldFail ? 2 : 0,
    outputPath: written.jsonPath.replace(/\\/g, '/'),
    markdownReportPath: written.markdownPath.replace(/\\/g, '/'),
    sarifReportPath: written.sarifPath.replace(/\\/g, '/'),
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

function main() {
  const result = runSkillPerformanceAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runSkillAudit: runSkillPerformanceAudit,
  runSkillPerformanceAudit,
};

if (require.main === module) {
  main();
}
