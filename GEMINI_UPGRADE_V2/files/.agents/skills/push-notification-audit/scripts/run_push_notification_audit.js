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
const DEFAULT_DIRS = ['notifications'];
const JS_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);

const RULES = [
  {
    ruleId: 'PUSH-NOTIF-001',
    severity: 'error',
    category: 'notifications',
    message: 'Push token registration lacks explicit cleanup or error handling.',
    remediation: 'Provide catch blocks or invalid token delete routines in the registration lifecycle.',
    confidence: 'medium',
  },
  {
    ruleId: 'PUSH-NOTIF-002',
    severity: 'error',
    category: 'notifications',
    message: 'Missing user notification preference gating check before push dispatch.',
    remediation: 'Check user notification preferences from the database before triggering a push notification.',
    confidence: 'high',
  },
  {
    ruleId: 'PUSH-NOTIF-003',
    severity: 'warn',
    category: 'notifications',
    message: 'Notification trigger does not specify a channel or category.',
    remediation: 'Pass a channelId or categoryId to allow the operating system to categorize the notification.',
    confidence: 'medium',
  },
  {
    ruleId: 'PUSH-NOTIF-004',
    severity: 'warn',
    category: 'notifications',
    message: 'Notification queue does not enforce a maximum retry count limit.',
    remediation: 'Define a max_retries or retryCount threshold on queue execution loop.',
    confidence: 'high',
  }
];

function scanFile(filePath, findings) {
  const source = readText(filePath);
  if (!source) return;

  const relPath = relativeToRoot(ACTIVE_ROOT, filePath);

  // PUSH-NOTIF-001: Push token registration cleanup/error handling
  if (relPath.includes('PushTokenManager') && /register/i.test(source)) {
    if (!/catch\b|\.catch\b/i.test(source)) {
      findings.push({
        ruleId: 'PUSH-NOTIF-001',
        severity: 'error',
        category: 'notifications',
        file: relPath,
        line: 1,
        message: 'Push token registration does not implement an explicit catch block for cleanup.',
        evidence: 'register function signature',
        remediation: 'Wrap token registration call in try/catch and clean up local token on error.',
      });
    }
  }

  // PUSH-NOTIF-002: Preference gating check
  if (relPath.includes('smart-batching') || relPath.includes('send') || relPath.includes('trigger')) {
    if (/sendPush|triggerNotification/i.test(source) && !/preference|gate/i.test(source)) {
      findings.push({
        ruleId: 'PUSH-NOTIF-002',
        severity: 'error',
        category: 'notifications',
        file: relPath,
        line: 1,
        message: 'Push dispatch lacks check for user notification preferences.',
        evidence: 'trigger or send function signature',
        remediation: 'Add a preference check query before executing the dispatch function.',
      });
    }
  }

  // PUSH-NOTIF-003: Channel/category checks
  const scheduleRegex = /(?:scheduleNotificationAsync|presentNotificationAsync)\s*\(\s*\{([\s\S]*?)\}/g;
  let scheduleMatch;
  while ((scheduleMatch = scheduleRegex.exec(source)) !== null) {
    const params = scheduleMatch[1];
    if (!/channelId|categoryId/i.test(params)) {
      findings.push({
        ruleId: 'PUSH-NOTIF-003',
        severity: 'warn',
        category: 'notifications',
        file: relPath,
        line: lineOfIndex(source, scheduleMatch.index),
        message: 'Notification schedule call is missing channelId or categoryId.',
        evidence: scheduleMatch[0],
        remediation: 'Pass a channelId or categoryId property inside the notification trigger params.',
      });
    }
  }

  // PUSH-NOTIF-004: Queue retry check
  if (relPath.includes('QueueService') && /retry|process/i.test(source)) {
    if (!/maxRetries|max_retries|retryCount|retry_limit/i.test(source)) {
      findings.push({
        ruleId: 'PUSH-NOTIF-004',
        severity: 'warn',
        category: 'notifications',
        file: relPath,
        line: 1,
        message: 'Queue processing function does not enforce a maximum retry count limit.',
        evidence: 'process or retry queue loop',
        remediation: 'Define a constant limit for maxRetries (e.g. 3 or 5) and increment retry count on failure.',
      });
    }
  }
}

function runPushNotificationAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/push-notification-audit.json',
    failOn: 'none',
  });

  ACTIVE_ROOT = rootDir;

  const fileScope = resolveAuditFiles(rootDir, args, { includeTests: args.includeTests, extensions: JS_EXTENSIONS });
  const files = fileScope.files;
  const findings = [];

  files.forEach((filePath) => scanFile(filePath, findings));

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'push-notification-audit',
    title: 'Push Notification Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue: findings,
    notes: [
      'This scanner checks notifications codebase files for token lifecycle and preference settings.',
    ],
    extraJson: { filesScanned: files.length },
  });

  printSummary('push-notification-audit', written.payload);

  return {
    ...written.payload,
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

if (require.main === module) {
  const result = runPushNotificationAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runPushNotificationAudit,
};
