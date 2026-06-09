#!/usr/bin/env node
// CLI options supported: --root, --changed-files, --changed-files-file, --output
const path = require('path');
const {
  parseCommonArgsWithRoot,
  loadJson,
  writeAuditArtifacts,
  printSummary,
} = require('../../_shared/audit_toolkit');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
let ACTIVE_ROOT = ROOT;

const RULES = [
  {
    ruleId: 'DEP-HLTH-001',
    severity: 'error',
    category: 'dependencies',
    message: 'Unpinned dependency version (declared as * or latest) in package.json.',
    remediation: 'Pin the package version to a stable release to ensure deterministic builds.',
    confidence: 'high',
  },
  {
    ruleId: 'DEP-HLTH-002',
    severity: 'warn',
    category: 'dependencies',
    message: 'Duplicate dependency declaration in both dependencies and devDependencies.',
    remediation: 'Remove the package from one of the lists to prevent caching or lockfile resolution conflicts.',
    confidence: 'high',
  },
  {
    ruleId: 'DEP-HLTH-003',
    severity: 'error',
    category: 'dependencies',
    message: 'Copyleft dependency violating project compliance policy.',
    remediation: 'Avoid copyleft licensed dependencies (GPL, AGPL) unless explicitly approved.',
    confidence: 'medium',
  }
];

function runDependencyHealthAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: ['.'],
    output: '.tmp/dependency-health-audit.json',
    failOn: 'none',
  });

  ACTIVE_ROOT = rootDir;
  const findings = [];

  const packageJsonPath = path.join(rootDir, 'package.json');
  const pkg = loadJson(packageJsonPath);

  if (pkg) {
    const deps = pkg.dependencies || {};
    const devDeps = pkg.devDependencies || {};

    const allDeps = Object.keys(deps);
    const allDevDeps = Object.keys(devDeps);

    // DEP-HLTH-001: Unpinned dependencies check
    Object.entries(deps).forEach(([name, version]) => {
      if (version === '*' || version === 'latest' || version === '') {
        findings.push({
          ruleId: 'DEP-HLTH-001',
          severity: 'error',
          category: 'dependencies',
          file: 'package.json',
          line: 1,
          message: `Dependency "${name}" has unpinned version "${version}".`,
          evidence: `"${name}": "${version}"`,
          remediation: 'Pin the dependency to a specific version.',
        });
      }
    });

    Object.entries(devDeps).forEach(([name, version]) => {
      if (version === '*' || version === 'latest' || version === '') {
        findings.push({
          ruleId: 'DEP-HLTH-001',
          severity: 'error',
          category: 'dependencies',
          file: 'package.json',
          line: 1,
          message: `Dev dependency "${name}" has unpinned version "${version}".`,
          evidence: `"${name}": "${version}"`,
          remediation: 'Pin the dev dependency to a specific version.',
        });
      }
    });

    // DEP-HLTH-002: Duplicate declarations check
    allDeps.forEach((name) => {
      if (devDeps.hasOwnProperty(name)) {
        findings.push({
          ruleId: 'DEP-HLTH-002',
          severity: 'warn',
          category: 'dependencies',
          file: 'package.json',
          line: 1,
          message: `Dependency "${name}" is declared in both dependencies and devDependencies.`,
          evidence: `duplicate: "${name}"`,
          remediation: 'Remove from devDependencies if it is required for production, or vice-versa.',
        });
      }
    });

    // DEP-HLTH-003: Simple check for known copyleft or GPL libraries
    const copyleftBlacklist = [
      /gpl/i,
      /agpl/i,
    ];
    allDeps.forEach((name) => {
      for (const pattern of copyleftBlacklist) {
        if (pattern.test(name)) {
          findings.push({
            ruleId: 'DEP-HLTH-003',
            severity: 'error',
            category: 'dependencies',
            file: 'package.json',
            line: 1,
            message: `Copyleft-pattern dependency "${name}" detected in production list.`,
            evidence: `"${name}"`,
            remediation: 'Ensure the package is not copyleft-licensed, or find a MIT/Apache-2.0 alternative.',
          });
        }
      }
    });
  }

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'dependency-health-audit',
    title: 'Dependency Health Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue: findings,
    notes: [
      'This scanner checks package.json dependency declarations.',
    ],
    extraJson: { filesScanned: pkg ? 1 : 0 },
  });

  printSummary('dependency-health-audit', written.payload);

  return {
    ...written.payload,
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

if (require.main === module) {
  const result = runDependencyHealthAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runDependencyHealthAudit,
};
