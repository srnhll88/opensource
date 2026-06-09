#!/usr/bin/env node
// CLI options supported: --root, --changed-files, --changed-files-file, --output
const path = require('path');
const fs = require('fs');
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
const DEFAULT_DIRS = ['features', 'auth', 'notifications', 'shared'];
const JS_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);

const RULES = [
  {
    ruleId: 'BNDL-AST-001',
    severity: 'error',
    category: 'assets',
    message: 'Oversized static asset detected in assets directory.',
    remediation: 'Compress or optimize the image (e.g. converting to webp or using tinypng) to keep binary size small.',
    confidence: 'high',
  },
  {
    ruleId: 'BNDL-AST-002',
    severity: 'warn',
    category: 'assets',
    message: 'Direct import of basic react-native Image component.',
    remediation: 'Use expo-image or a CachedImage custom wrapper to enable faster rendering and caching.',
    confidence: 'high',
  },
  {
    ruleId: 'BNDL-AST-003',
    severity: 'error',
    category: 'assets',
    message: 'Asset file size exceeds configured perf-budgets.json threshold.',
    remediation: 'Reduce asset size or adjust budget limitations inside perf-budgets.json.',
    confidence: 'high',
  },
  {
    ruleId: 'BNDL-AST-004',
    severity: 'warn',
    category: 'assets',
    message: 'Metro config does not enable modern resolver flags.',
    remediation: 'Configure unstable_enablePackageExports to true inside metro.config.js for package resolution compliance.',
    confidence: 'high',
  }
];

function scanCodeFile(filePath, findings) {
  const source = readText(filePath);
  if (!source) return;

  const relPath = relativeToRoot(ACTIVE_ROOT, filePath);

  // BNDL-AST-002: Check for direct import of Image from react-native
  // Look for: import { ... Image ... } from 'react-native'
  const imageImportRegex = /import\s+[^}]*?\bImage\b[^]*?from\s+['"`]react-native['"`]/g;
  let match;
  while ((match = imageImportRegex.exec(source)) !== null) {
    findings.push({
      ruleId: 'BNDL-AST-002',
      severity: 'warn',
      category: 'assets',
      file: relPath,
      line: lineOfIndex(source, match.index),
      message: 'Direct import of basic react-native Image component detected.',
      evidence: match[0],
      remediation: 'Replace with expo-image or a custom CachedImage wrapper for improved performance.',
    });
  }
}

function runBundleAssetAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/bundle-asset-audit.json',
    failOn: 'none',
  });

  ACTIVE_ROOT = rootDir;
  const findings = [];

  // BNDL-AST-001 & BNDL-AST-003: Check assets and budgets
  const assetsDir = path.join(rootDir, 'assets');
  let maxAssetSizeLimit = 500 * 1024; // 500KB default limit for single assets
  const budgetPath = path.join(rootDir, 'perf-budgets.json');

  if (fs.existsSync(budgetPath)) {
    try {
      const budgets = JSON.parse(fs.readFileSync(budgetPath, 'utf8'));
      if (budgets && budgets.maxAssetSizeKb) {
        maxAssetSizeLimit = budgets.maxAssetSizeKb * 1024;
      }
    } catch (_err) {
      // ignore parsing error
    }
  }

  if (fs.existsSync(assetsDir)) {
    const files = fs.readdirSync(assetsDir);
    files.forEach((file) => {
      const fullPath = path.join(assetsDir, file);
      const stat = fs.statSync(fullPath);
      if (stat.isFile()) {
        const sizeBytes = stat.size;
        const relPath = relativeToRoot(rootDir, fullPath);

        // BNDL-AST-001: General size threshold (500KB)
        if (sizeBytes > 500 * 1024) {
          findings.push({
            ruleId: 'BNDL-AST-001',
            severity: 'error',
            category: 'assets',
            file: relPath,
            line: 1,
            message: `Static asset "${file}" is oversized (${(sizeBytes / 1024).toFixed(1)} KB).`,
            evidence: `size: ${sizeBytes} bytes`,
            remediation: 'Compress this image using tinypng, webp conversion, or resize it to meet size guidelines.',
          });
        }

        // BNDL-AST-003: Budget violation check
        if (sizeBytes > maxAssetSizeLimit) {
          findings.push({
            ruleId: 'BNDL-AST-003',
            severity: 'error',
            category: 'assets',
            file: relPath,
            line: 1,
            message: `Asset "${file}" violates size budget limits (exceeds ${(maxAssetSizeLimit / 1024).toFixed(1)} KB limit).`,
            evidence: `size: ${sizeBytes} bytes`,
            remediation: 'Reduce the file dimensions/quality or adjust the limit in perf-budgets.json.',
          });
        }
      }
    });
  }

  // Scan JS/TS code files for basic Image imports
  const fileScope = resolveAuditFiles(rootDir, args, { includeTests: args.includeTests, extensions: JS_EXTENSIONS });
  fileScope.files.forEach((filePath) => scanCodeFile(filePath, findings));

  // BNDL-AST-004: Metro configuration audit
  const metroConfigPath = path.join(rootDir, 'metro.config.js');
  const metroSource = readText(metroConfigPath);
  if (metroSource) {
    if (!/unstable_enablePackageExports\s*=\s*true/i.test(metroSource)) {
      findings.push({
        ruleId: 'BNDL-AST-004',
        severity: 'warn',
        category: 'assets',
        file: 'metro.config.js',
        line: 1,
        message: 'Metro bundler is missing unstable_enablePackageExports flag configuration.',
        evidence: 'missing unstable_enablePackageExports',
        remediation: 'Explicitly enable config.resolver.unstable_enablePackageExports = true in metro.config.js.',
      });
    }
  }

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'bundle-and-asset-audit',
    title: 'Bundle & Asset Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue: findings,
    notes: [
      'Statically audits assets directories and image imports.',
    ],
    extraJson: { filesScanned: fileScope.files.length + 1 },
  });

  printSummary('bundle-and-asset-audit', written.payload);

  return {
    ...written.payload,
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

if (require.main === module) {
  const result = runBundleAssetAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runBundleAssetAudit,
};
