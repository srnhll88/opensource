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
} = require('../../_shared/audit_toolkit');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
let ACTIVE_ROOT = ROOT;
const DEFAULT_DIRS = ['features', 'services', 'database', 'shared', 'auth', 'notifications', 'config'];
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.sql']);

function printUsage() {
  console.log('Usage: node .agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js [--feature=<name>|--dirs=<csv>] [--output=<path>] [--fail-on=none|warn|error] [--include-tests] [--changed-files=<csv>] [--changed-files-file=<path>] [--suppressions=<path>] [--strict-suppressions[=true|false]] [--suppression-ledger-out=<path>] [--emit-fix-plan[=<path>]] [--root=<repo-root>]');
}

function add(findings, source, filePath, match, finding) {
  findings.push({
    ruleId: finding.ruleId,
    severity: finding.severity,
    category: finding.category,
    file: relativeToRoot(ACTIVE_ROOT, filePath),
    line: lineOfIndex(source, match.index),
    message: finding.message,
    evidence: String(match[0] || '').slice(0, 260),
    confidence: finding.confidence || 'medium',
    remediation: finding.remediation,
    fix: finding.fix || null,
  });
}

function scanRegex(source, regex, callback) {
  let match;
  while ((match = regex.exec(source)) !== null) {
    callback(match);
  }
}

function scanFile(filePath, findings) {
  const source = readText(filePath);
  if (!source) return;

  scanRegex(source, /\bfetch\s*\([^)]*\{[\s\S]{0,220}?method\s*:\s*['"`](POST|PUT|PATCH|DELETE)['"`]/gi, (match) => {
    const nearby = source.slice(Math.max(0, match.index - 220), Math.min(source.length, match.index + 320));
    if (!/retry|queue|replay|offline|backoff|reconnect/i.test(nearby)) {
      add(findings, source, filePath, match, {
        ruleId: 'SYNC-NET-001',
        severity: 'warn',
        category: 'network-write',
        message: 'Network write appears without nearby retry, queue, or reconnect handling.',
        remediation: 'Define how the write behaves when offline and on transient failure.',
        confidence: 'medium',
      });
    }
    if (!/try\s*\{|\.catch\s*\(/.test(nearby)) {
      add(findings, source, filePath, match, {
        ruleId: 'SYNC-NET-002',
        severity: 'error',
        category: 'network-write',
        message: 'Network write appears without try/catch or explicit catch handling.',
        remediation: 'Handle failure explicitly and decide whether to retry, queue, or surface recovery UX.',
        confidence: 'medium',
      });
    }
    if (!/AbortController|timeout|signal\s*:/.test(nearby)) {
      add(findings, source, filePath, match, {
        ruleId: 'SYNC-NET-003',
        severity: 'warn',
        category: 'network-cancellation',
        message: 'fetch write appears without timeout or cancellation support.',
        remediation: 'Use AbortController or a timeout wrapper on unstable network paths.',
        confidence: 'medium',
      });
    }
  });

  scanRegex(source, /\.(update|delete)\s*\([^)]*\)(?![\s\S]{0,120}?\.\s*(?:eq|match|filter|in|contains|or)\s*\()/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'SYNC-SUPABASE-002',
    severity: 'error',
    category: 'supabase-mutation-scope',
    message: `Supabase ${match[1]} appears without row filters.`,
    remediation: 'Scope the mutation before it can fan out into unintended synced writes.',
    confidence: 'medium',
  }));

  scanRegex(source, /\.upsert\s*\(([^)]*)\)(?![\s\S]{0,80}?onConflict)/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'SYNC-SUPABASE-003',
    severity: 'warn',
    category: 'supabase-upsert',
    message: 'Supabase upsert appears without onConflict.',
    remediation: 'Make merge behavior deterministic with an explicit conflict target.',
    confidence: 'high',
  }));

  scanRegex(source, /\.(insert|update|upsert|delete)\s*\([^)]*\)/g, (match) => {
    const nearby = source.slice(Math.max(0, match.index - 220), Math.min(source.length, match.index + 320));
    if (!/try\s*\{|\.catch\s*\(|retry|queue|offline|replay|backoff/i.test(nearby)) {
      add(findings, source, filePath, match, {
        ruleId: 'SYNC-SUPABASE-004',
        severity: 'error',
        category: 'supabase-write',
        message: 'Supabase write appears without explicit failure/replay handling.',
        remediation: 'Handle offline/network failure and define retry or queue behavior for the mutation.',
        confidence: 'medium',
      });
    } else if (!/retry|queue|offline|replay|backoff/i.test(nearby)) {
      add(findings, source, filePath, match, {
        ruleId: 'SYNC-SUPABASE-001',
        severity: 'warn',
        category: 'supabase-write',
        message: 'Supabase write appears without nearby retry/queue/replay signals.',
        remediation: 'Document or implement replay-safe offline behavior around the write path.',
        confidence: 'medium',
      });
    }
  });

  scanRegex(source, /\bid\s*:\s*(?:Date\.now\(|Math\.random\(|new\s+Date\()/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'SYNC-ID-001',
    severity: 'error',
    category: 'identity',
    message: 'Timestamp/random-generated ID detected in a sync write path.',
    remediation: 'Use stable UUIDs or repo-standard ID helpers to avoid replay conflicts.',
    confidence: 'high',
  }));

  scanRegex(source, /\b(?:db|powerSync)\.(?:execute|exec)\s*\(/g, (match) => {
    const nearby = source.slice(Math.max(0, match.index - 260), Math.min(source.length, match.index + 320));
    if (!/writeTransaction\s*\(/.test(nearby)) {
      add(findings, source, filePath, match, {
        ruleId: 'SYNC-POWERSYNC-001',
        severity: 'error',
        category: 'powersync-transaction',
        message: 'Direct local write appears outside writeTransaction.',
        remediation: 'Wrap local writes in writeTransaction so replay stays atomic.',
        confidence: 'medium',
      });
    }
  });

  scanRegex(source, /(?:db|powerSync)\.(?:execute|exec)\s*\(\s*`[\s\S]{0,260}?\$\{[\s\S]*?`/g, (match) => add(findings, source, filePath, match, {
    ruleId: /where|set|values/i.test(match[0]) ? 'SYNC-POWERSYNC-003' : 'SYNC-POWERSYNC-002',
    severity: /where|set|values/i.test(match[0]) ? 'error' : 'warn',
    category: 'powersync-sql',
    message: /where|set|values/i.test(match[0])
      ? 'High-risk interpolated local write SQL detected.'
      : 'Interpolated local write SQL detected; verify placeholder and replay safety.',
    remediation: 'Use placeholders or tightly allowlisted fragments in local write SQL.',
    confidence: 'medium',
  }));

  scanRegex(source, /AsyncStorage\.(?:setItem|multiSet)\s*\(([^)]*)\)/g, (match) => {
    if (/(sync|queue|pending)/i.test(match[1])) {
      add(findings, source, filePath, match, {
        ruleId: 'SYNC-STORAGE-001',
        severity: 'warn',
        category: 'offline-storage',
        message: 'AsyncStorage key suggests pending sync or queue durability logic.',
        remediation: 'Verify replay, cleanup, corruption recovery, and drain guarantees for the queue.',
        confidence: 'medium',
      });
    }
    const lineStart = source.lastIndexOf('\n', match.index);
    const lineEnd = source.indexOf('\n', match.index);
    const line = source.slice(lineStart + 1, lineEnd === -1 ? undefined : lineEnd);
    if (!/^\s*(?:await|return)\s+/i.test(line.trim())) {
      add(findings, source, filePath, match, {
        ruleId: 'SYNC-STORAGE-002',
        severity: 'warn',
        category: 'offline-storage',
        message: 'AsyncStorage write does not appear to be awaited or returned.',
        remediation: 'Await local durability writes so pending offline state is not silently dropped.',
        confidence: 'high',
      });
    }
  });

  scanRegex(source, /setInterval\s*\(|setTimeout\s*\(/g, (match) => {
    const nearby = source.slice(match.index, Math.min(source.length, match.index + 220));
    if (/retry|reconnect|poll|backoff/i.test(nearby) && !/maxAttempts|maxRetries|attempt\s*[<>=]/i.test(nearby)) {
      add(findings, source, filePath, match, {
        ruleId: 'SYNC-RETRY-001',
        severity: 'warn',
        category: 'retry-control',
        message: 'Retry-style timer logic appears without max-attempt guards.',
        remediation: 'Bound retries and define escalation behavior for repeated failures.',
        confidence: 'medium',
      });
    }
  });
}

function runSkillOfflineSyncAudit(options = {}) {
    const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/offline-sync-audit.skill.json',
    failOn: 'none',
  });

  ACTIVE_ROOT = rootDir;

  if (args.help) {
    printUsage();
    return { exitCode: 0, help: true };
  }

  const fileScope = resolveAuditFiles(rootDir, args, { includeTests: args.includeTests, extensions: SOURCE_EXTENSIONS });
  const files = fileScope.files;
  args.changedFiles = fileScope.changedFiles;
  const findings = [];
  files.forEach((filePath) => scanFile(filePath, findings));
  const manualReviewQueue = findings.filter((finding) => finding.severity === 'error' || finding.confidence !== 'high');

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'offline-sync-audit',
    title: 'Offline Sync Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue,
    notes: [
      'This audit focuses on retry, replay, mutation scope, local durability, and queue safety signals.',
      'Treat error-level findings as blockers for changed sync-touching scopes.',
    ],
    extraJson: { filesScanned: files.length },
  });

  printSummary('offline-sync-audit', written.payload);
  console.log(`[offline-sync-audit] JSON: ${relativeToRoot(rootDir, written.jsonPath)}`);
  console.log(`[offline-sync-audit] Markdown: ${relativeToRoot(rootDir, written.markdownPath)}`);
  console.log(`[offline-sync-audit] SARIF: ${relativeToRoot(rootDir, written.sarifPath)}`);

  return {
    ...written.payload,
    report: written.payload,
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    outputPath: written.jsonPath,
    markdownReportPath: written.markdownPath,
    sarifReportPath: written.sarifPath,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
    outputPaths: {
      jsonPath: written.jsonPath,
      markdownPath: written.markdownPath,
      sarifPath: written.sarifPath,
    },
  };
}

function main() {
  const result = runSkillOfflineSyncAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runSkillAudit: runSkillOfflineSyncAudit,
  runSkillOfflineSyncAudit,
};

if (require.main === module) {
  main();
}
