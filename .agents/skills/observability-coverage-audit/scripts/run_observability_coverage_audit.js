#!/usr/bin/env node
// CLI options supported: --root, --changed-files, --changed-files-file, --output
const path = require('path');
const {
  parseCommonArgsWithRoot,
  resolveAuditFiles,
  readText,
  lineOfIndex,
  relativeToRoot,
  writeAuditArtifacts,
  printSummary,
} = require('../../_shared/audit_toolkit');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
let ACTIVE_ROOT = ROOT;
const DEFAULT_DIRS = ['features', 'auth', 'notifications', 'shared', 'observability'];
const JS_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);

const RULES = [
  {
    ruleId: 'OBS-COV-001',
    severity: 'warn',
    category: 'observability',
    message: 'Swallowed exception: empty catch block detected.',
    remediation: 'Ensure catch blocks log the exception via custom logger / Sentry, or rethrow the error.',
    confidence: 'high',
  },
  {
    ruleId: 'OBS-COV-002',
    severity: 'warn',
    category: 'observability',
    message: 'Direct console.* logging usage detected.',
    remediation: 'Use the custom namespaced logger (e.g. logger.info or logger.error) instead of raw console statements to ensure log level filters and redactions are respected.',
    confidence: 'high',
  },
  {
    ruleId: 'OBS-COV-003',
    severity: 'warn',
    category: 'observability',
    message: 'Screen component lacks ErrorBoundary wrap or Sentry wrapper.',
    remediation: 'Wrap main screens with ErrorBoundary or use Sentry.withErrorBoundary for crash tracking.',
    confidence: 'medium',
  },
  {
    ruleId: 'OBS-COV-004',
    severity: 'warn',
    category: 'observability',
    message: 'PowerSync replication/connector error handling omission.',
    remediation: 'Ensure try/catch and logging wraps all PowerSync remote upload/download replication operations.',
    confidence: 'medium',
  }
];

function scanFile(filePath, findings) {
  const source = readText(filePath);
  if (!source) return;

  const relPath = relativeToRoot(ACTIVE_ROOT, filePath);

  // Skip the logger itself to avoid infinite warning loop
  if (relPath.includes('shared/logger.ts') || relPath.includes('observability/sentry.ts')) {
    return;
  }

  // Skip tests/mocks/scratch
  const isTest = /(?:^|\/)__tests__\//.test(relPath) || relPath.includes('.test.') || relPath.includes('.spec.');
  if (isTest) return;

  // OBS-COV-001: Swallowed try/catch block
  // catch (err) { }
  // We matches empty catch blocks or catch blocks containing only comments or whitespace
  const catchRegex = /catch\s*\(\s*([a-zA-Z0-9_$]*)\s*\)\s*\{([^}]*)\}/g;
  let catchMatch;
  while ((catchMatch = catchRegex.exec(source)) !== null) {
    const body = catchMatch[2].trim();
    // If catch body is empty, or only contains comments (e.g. /* noop */, // todo)
    const isSwallowed = body === '' || /^\/\*[\s\S]*?\*\/$/.test(body) || /^\/\/.*$/.test(body);
    // Exclude if it has an explicit comment saying "noop", "ignore", "expected", "suppress"
    const isExplicitlyIgnored = /noop|ignore|expected|suppress/i.test(body);

    if (isSwallowed && !isExplicitlyIgnored) {
      findings.push({
        ruleId: 'OBS-COV-001',
        severity: 'warn',
        category: 'observability',
        file: relPath,
        line: lineOfIndex(source, catchMatch.index),
        message: 'Swallowed exception: catch block is empty or contains no log statement.',
        evidence: catchMatch[0],
        remediation: 'Log the error using logger.error(err) or captureException(err) to ensure observability.',
      });
    }
  }

  // OBS-COV-002: Direct console.* logging usage
  const consoleRegex = /console\.(log|warn|error|info|debug)\b/g;
  let consoleMatch;
  while ((consoleMatch = consoleRegex.exec(source)) !== null) {
    findings.push({
      ruleId: 'OBS-COV-002',
      severity: 'warn',
      category: 'observability',
      file: relPath,
      line: lineOfIndex(source, consoleMatch.index),
      message: `Direct console.${consoleMatch[1]} statement detected.`,
      evidence: consoleMatch[0],
      remediation: 'Replace with the shared logger utility (e.g. logger.info or logger.error).',
    });
  }

  // OBS-COV-003: Check if screen file lacks ErrorBoundary
  if (relPath.includes('Screen.tsx') || relPath.includes('Screen.ts')) {
    if (!/ErrorBoundary|withErrorBoundary|Sentry/i.test(source)) {
      findings.push({
        ruleId: 'OBS-COV-003',
        severity: 'warn',
        category: 'observability',
        file: relPath,
        line: 1,
        message: 'Screen component does not declare or use ErrorBoundary or Sentry crash tracking.',
        evidence: 'Screen component signature',
        remediation: 'Wrap the screen export or render path with an ErrorBoundary component.',
      });
    }
  }
}

function runObservabilityCoverageAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/observability-coverage-audit.json',
    failOn: 'none',
  });

  ACTIVE_ROOT = rootDir;

  const fileScope = resolveAuditFiles(rootDir, args, { includeTests: args.includeTests, extensions: JS_EXTENSIONS });
  const files = fileScope.files;
  const findings = [];

  files.forEach((filePath) => scanFile(filePath, findings));

  // OBS-COV-004: PowerSync replication/connector error check
  const connectorPath = path.join(rootDir, 'database', 'connector.ts');
  const connectorSource = readText(connectorPath);
  if (connectorSource) {
    // Check if uploadData or fetchCredentials uses log/catch
    if (!/log|logger|error|captureException/i.test(connectorSource)) {
      findings.push({
        ruleId: 'OBS-COV-004',
        severity: 'warn',
        category: 'observability',
        file: 'database/connector.ts',
        line: 1,
        message: 'PowerSyncConnector uploadData replication functions might lack error logging telemetry.',
        evidence: 'connector methods definitions',
        remediation: 'Ensure all remote database upload and credential sync queries log errors or pass exceptions to Sentry.',
      });
    }
  }

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'observability-coverage-audit',
    title: 'Observability Coverage Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue: findings,
    notes: [
      'Statically audits logging and try/catch patterns.',
    ],
    extraJson: { filesScanned: files.length },
  });

  printSummary('observability-coverage-audit', written.payload);

  return {
    ...written.payload,
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

if (require.main === module) {
  const result = runObservabilityCoverageAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runObservabilityCoverageAudit,
};
