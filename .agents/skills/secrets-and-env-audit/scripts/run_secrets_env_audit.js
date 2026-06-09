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
const DEFAULT_DIRS = ['features', 'auth', 'notifications', 'shared', 'config', 'database'];
const JS_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);

const RULES = [
  {
    ruleId: 'SEC-ENV-001',
    severity: 'error',
    category: 'secrets',
    message: 'Service role key or administrative secret references detected on client side.',
    remediation: 'Remove administrative service role keys from client-side code; use the anonymous key instead.',
    confidence: 'high',
  },
  {
    ruleId: 'SEC-ENV-002',
    severity: 'warn',
    category: 'secrets',
    message: 'Direct environment access using process.env without EXPO_PUBLIC_ prefix.',
    remediation: 'Use EXPO_PUBLIC_ prefix for environment variables accessed in React Native client-side code.',
    confidence: 'high',
  },
  {
    ruleId: 'SEC-ENV-003',
    severity: 'error',
    category: 'secrets',
    message: 'Hardcoded API key or private credentials pattern detected.',
    remediation: 'Move hardcoded credentials to environment variables and inject them securely.',
    confidence: 'medium',
  },
  {
    ruleId: 'SEC-ENV-004',
    severity: 'error',
    category: 'secrets',
    message: 'Committed private environment file detected.',
    remediation: 'Ensure .env and other private files are added to .gitignore and removed from Git tracking.',
    confidence: 'high',
  }
];

function scanFile(filePath, findings) {
  const source = readText(filePath);
  if (!source) return;

  const relPath = relativeToRoot(ACTIVE_ROOT, filePath);

  // Skip test/mock files for hardcoded key checks
  const isTest = /(?:^|\/)__tests__\//.test(relPath) || relPath.includes('.test.') || relPath.includes('.spec.');

  // SEC-ENV-001: Service role key check
  const serviceRoleRegex = /(?:service_role|service-role|sb_service_role|supabase_service_role)\b/gi;
  let serviceRoleMatch;
  while ((serviceRoleMatch = serviceRoleRegex.exec(source)) !== null) {
    if (!isTest) {
      findings.push({
        ruleId: 'SEC-ENV-001',
        severity: 'error',
        category: 'secrets',
        file: relPath,
        line: lineOfIndex(source, serviceRoleMatch.index),
        message: 'Potential service role key usage detected on client side.',
        evidence: source.slice(serviceRoleMatch.index - 20, serviceRoleMatch.index + 40),
        remediation: 'Ensure service role keys are only referenced in secure backend environments.',
      });
    }
  }

  // SEC-ENV-002: Direct process.env access without EXPO_PUBLIC_ prefix
  const processEnvRegex = /process\.env\.([A-Z0-9_]+)/g;
  let processEnvMatch;
  while ((processEnvMatch = processEnvRegex.exec(source)) !== null) {
    const varName = processEnvMatch[1];
    const allowed = ['NODE_ENV', 'EXPO_OS', 'EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_ANON_KEY'];
    if (!varName.startsWith('EXPO_PUBLIC_') && !allowed.includes(varName)) {
      findings.push({
        ruleId: 'SEC-ENV-002',
        severity: 'warn',
        category: 'secrets',
        file: relPath,
        line: lineOfIndex(source, processEnvMatch.index),
        message: `Environment access process.env.${varName} lacks EXPO_PUBLIC_ prefix on client.`,
        evidence: processEnvMatch[0],
        remediation: `Rename environment variable to EXPO_PUBLIC_${varName} or use a secure server environment.`,
      });
    }
  }

  // SEC-ENV-003: Hardcoded API key patterns
  const hardcodedRegex = /(?:api_key|apikey|supabase_key|client_secret|private_key|secret_key)\s*=\s*['"`]([a-zA-Z0-9_\-\.]{15,})['"`]/gi;
  let hardcodedMatch;
  while ((hardcodedMatch = hardcodedRegex.exec(source)) !== null) {
    const secretVal = hardcodedMatch[1];
    const isPlaceholder = /placeholder|your-|todo|mock|fake|dummy|test-key/i.test(secretVal);
    if (!isPlaceholder && !isTest) {
      findings.push({
        ruleId: 'SEC-ENV-003',
        severity: 'error',
        category: 'secrets',
        file: relPath,
        line: lineOfIndex(source, hardcodedMatch.index),
        message: 'Hardcoded credentials or API key pattern detected.',
        evidence: hardcodedMatch[0].slice(0, 100),
        remediation: 'Use environment variables instead of hardcoding sensitive keys in source files.',
      });
    }
  }
}

function runSecretsEnvAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/secrets-env-audit.json',
    failOn: 'none',
  });

  ACTIVE_ROOT = rootDir;

  const fileScope = resolveAuditFiles(rootDir, args, { includeTests: args.includeTests, extensions: JS_EXTENSIONS });
  const files = fileScope.files;
  const findings = [];

  files.forEach((filePath) => scanFile(filePath, findings));

  // SEC-ENV-004: Check if any unignored .env files are in Git context (committed check)
  // Since we run statically, we can check if .env is physically present in dirs or resolved files
  const committedEnvPaths = ['.env', '.env.local', '.env.development', '.env.production', '.env.test'];
  for (const envFile of committedEnvPaths) {
    const absoluteEnv = path.join(rootDir, envFile);
    try {
      if (require('fs').existsSync(absoluteEnv)) {
        // Just verify if git tracks it (optional, but warning is safe to emit if it is in root)
        // Check git status to see if it is untracked or tracked
        const statusProc = require('child_process').spawnSync('git', ['ls-files', envFile], { cwd: rootDir, encoding: 'utf8' });
        if (statusProc.status === 0 && statusProc.stdout.trim() === envFile) {
          findings.push({
            ruleId: 'SEC-ENV-004',
            severity: 'error',
            category: 'secrets',
            file: envFile,
            line: 1,
            message: `Private environment file "${envFile}" is tracked and committed in Git.`,
            evidence: envFile,
            remediation: 'Remove the file from Git using "git rm --cached" and verify it is listed in .gitignore.',
          });
        }
      }
    } catch (_error) {
      // Git command failed or git not initialized
    }
  }

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'secrets-and-env-audit',
    title: 'Secrets and Env Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue: findings,
    notes: [
      'This scanner checks client-side directories for credential patterns and env variable prefixes.',
    ],
    extraJson: { filesScanned: files.length },
  });

  printSummary('secrets-and-env-audit', written.payload);

  return {
    ...written.payload,
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

if (require.main === module) {
  const result = runSecretsEnvAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runSecretsEnvAudit,
};
