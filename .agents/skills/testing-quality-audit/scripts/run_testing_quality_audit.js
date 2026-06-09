#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const {
  parseCommonArgsWithRoot,
  collectFiles,
  resolveChangedFiles,
  filterFilesByChangedFiles,
  readText,
  lineOfIndex,
  relativeToRoot,
  writeAuditArtifacts,
  printSummary,
  isTestFile,
  resolveFeatureDir,
} = require('../../_shared/audit_toolkit');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
let ACTIVE_ROOT = ROOT;
const DEFAULT_DIRS = ['features', 'auth', 'shared', 'services', '__tests__'];
const TEST_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);
const RULE_CATALOG = [
  'TEST-ONLY-001',
  'TEST-SKIP-001',
  'TEST-TODO-001',
  'TEST-DISABLED-001',
  'TEST-MOCK-001',
  'TEST-TIMER-001',
  'TEST-FLAKY-001',
  'TEST-ASSERT-001',
  'TEST-ASSERT-002',
  'TEST-ASYNC-001',
  'TEST-ASYNC-002',
  'TEST-SIZE-001',
  'TEST-COVERAGE-001',
  'TEST-COVERAGE-002',
];

function printUsage() {
  console.log('Usage: node .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js [--feature=<name>|--dirs=<csv>] [--output=<path>] [--fail-on=none|warn|error] [--include-tests] [--changed-files=<csv>] [--changed-files-file=<path>] [--suppressions=<path>] [--strict-suppressions[=true|false]] [--suppression-ledger-out=<path>] [--emit-fix-plan[=<path>]] [--root=<repo-root>]');
}

function add(findings, source, filePath, match, finding) {
  findings.push({
    ruleId: finding.ruleId,
    severity: finding.severity,
    category: finding.category,
    file: relativeToRoot(ACTIVE_ROOT, filePath),
    line: lineOfIndex(source, match.index),
    message: finding.message,
    evidence: String(match[0] || '').slice(0, 240),
    confidence: finding.confidence || 'high',
    remediation: finding.remediation,
    fix: finding.fix || null,
  });
}

function normalizeDir(dir) {
  return String(dir || '').replace(/\\/g, '/').replace(/^\.?\//, '').replace(/\/+$/, '');
}

function inferCompanionTestDirs(rootDir, dirs) {
  const explicit = new Set((dirs || []).map(normalizeDir));
  const inferred = new Set();
  for (const dir of explicit) {
    if (!dir) continue;
    if (/^features\//i.test(dir)) {
      const feature = dir.split('/')[1];
      const candidate = `__tests__/features/${feature}`;
      if (!explicit.has(candidate) && fs.existsSync(path.join(rootDir, candidate))) {
        inferred.add(candidate);
      }
    }
    if (/^(?:auth|notifications|shared|services)(?:\/|$)/i.test(dir)) {
      const candidate = `__tests__/${dir}`;
      if (!explicit.has(candidate) && fs.existsSync(path.join(rootDir, candidate))) {
        inferred.add(candidate);
      }
    }
  }
  return Array.from(inferred);
}

function listTestFiles(rootDir, dirs, changedFiles = []) {
  const mergedDirs = Array.from(
    new Set([
      ...(dirs || []),
      ...inferCompanionTestDirs(rootDir, dirs),
      ...((dirs || []).length === 0 ? ['__tests__'] : []),
    ])
  )
    .map(normalizeDir)
    .filter(Boolean);
  const discovered = collectFiles(rootDir, mergedDirs, { includeTests: true, extensions: TEST_EXTENSIONS }).filter((file) => isTestFile(relativeToRoot(rootDir, file)));
  return filterFilesByChangedFiles(rootDir, discovered, changedFiles);
}

function scanFile(filePath, findings) {
  const source = readText(filePath);
  if (!source) return;
  const executableTestFile = /\.(?:test|spec)\.[jt]sx?$/i.test(path.basename(filePath));

  const findTestBlockEnd = (startIndex) => {
    const nextTestPatterns = [/\n\s*(?:it|test)\s*\(/g, /\n\s*describe\s*\(/g];
    let endIndex = source.length;
    for (const pattern of nextTestPatterns) {
      pattern.lastIndex = startIndex + 1;
      const match = pattern.exec(source);
      if (match && match.index > startIndex) {
        endIndex = Math.min(endIndex, match.index);
      }
    }
    return Math.min(endIndex, startIndex + 6000);
  };

  const findCallCloseIndex = (startIndex) => {
    const openParenIndex = source.indexOf('(', startIndex);
    if (openParenIndex < 0) return -1;

    let depth = 0;
    let quote = '';
    let escaped = false;

    for (let index = openParenIndex; index < source.length; index += 1) {
      const char = source[index];
      if (quote) {
        if (escaped) {
          escaped = false;
          continue;
        }
        if (char === '\\') {
          escaped = true;
          continue;
        }
        if (char === quote) {
          quote = '';
        }
        continue;
      }

      if (char === '\'' || char === '"' || char === '`') {
        quote = char;
        continue;
      }

      if (char === '(') depth += 1;
      else if (char === ')') {
        depth -= 1;
        if (depth === 0) {
          return index;
        }
      }
    }

    return -1;
  };

  const ruleSpecs = [
    [/\b(?:it|test|describe)\.only\s*\(/g, 'TEST-ONLY-001', 'error', 'focused-tests', 'Focused tests (.only) committed.', 'Remove .only before merge.'],
    [/\b(?:it|test|describe)\.skip\s*\(/g, 'TEST-SKIP-001', 'warn', 'skipped-tests', 'Skipped tests (.skip) committed.', 'Remove .skip or document why the test cannot run.'],
    [/\b(?:it|test)\.todo\s*\(/g, 'TEST-TODO-001', 'warn', 'pending-tests', 'Pending test.todo detected.', 'Convert TODO tests into executable coverage or track them outside the test suite.'],
    [/\/\/\s*(?:it|test|describe)\s*\(/g, 'TEST-DISABLED-001', 'warn', 'commented-tests', 'Commented-out test block detected.', 'Remove dead test code or restore it as an active test.'],
    [/jest\.spyOn\s*\(/g, 'TEST-MOCK-001', 'warn', 'mocks', 'jest.spyOn used; verify restore cleanup exists.', 'Restore spies with mockRestore, restoreAllMocks, or scoped cleanup.'],
    [/jest\.useFakeTimers\s*\(/g, 'TEST-TIMER-001', 'warn', 'timers', 'Fake timers enabled; verify jest.useRealTimers cleanup exists.', 'Call jest.useRealTimers() in cleanup or afterEach.'],
    [/(?:setTimeout\s*\(|sleep\s*\(|wait\s*\(\s*\d{3,})/g, 'TEST-FLAKY-001', 'warn', 'flaky-timing', 'Timing-based wait pattern detected in tests.', 'Prefer deterministic async assertions such as waitFor or explicit event hooks.'],
  ];

  for (const [regex, ruleId, severity, category, message, remediation] of ruleSpecs) {
    let match;
    while ((match = regex.exec(source)) !== null) {
      let fix = null;
      if (ruleId === 'TEST-ONLY-001') {
        fix = {
          description: 'Remove the .only modifier before merge.',
          automationLevel: 'safe',
          kind: 'replace-text',
          search: String(match[0] || ''),
          replacement: String(match[0] || '').replace('.only', ''),
        };
      } else if (ruleId === 'TEST-SKIP-001') {
        fix = {
          description: 'Review whether the .skip modifier can be removed safely.',
          automationLevel: 'manual-review',
          kind: 'replace-text',
          search: String(match[0] || ''),
          replacement: String(match[0] || '').replace('.skip', ''),
        };
      } else if (ruleId === 'TEST-TODO-001') {
        fix = {
          description: 'Convert test.todo into an executable test or move it to tracked backlog work.',
          automationLevel: 'manual-review',
          kind: 'todo-conversion',
        };
      }
      if (ruleId === 'TEST-TIMER-001' && /jest\.useRealTimers\s*\(/.test(source)) {
        continue;
      }
      add(findings, source, filePath, match, { ruleId, severity, category, message, remediation, fix });
    }
  }

  const testBlocks = (source.match(/\b(?:it|test)\s*\(/g) || []).length;
  const expectCount = (source.match(/\bexpect\s*\(/g) || []).length;
  if (testBlocks > 0 && expectCount === 0) {
    add(findings, source, filePath, { index: 0, 0: 'test(' }, {
      ruleId: 'TEST-ASSERT-001',
      severity: 'error',
      category: 'assertions',
      message: 'Test file contains test blocks but no assertions.',
      remediation: 'Add observable assertions or remove empty test scaffolding.',
    });
  }

  let matcherless;
  const matcherlessRegex = /\bexpect\s*\(/g;
  while ((matcherless = matcherlessRegex.exec(source)) !== null) {
    const closeIndex = findCallCloseIndex(matcherless.index);
    if (closeIndex < 0) continue;
    const tail = source.slice(closeIndex, Math.min(source.length, closeIndex + 220));
    if (!/\)\s*\.(?:to[A-Z]|resolves|rejects|not\b)/s.test(tail)) {
      add(findings, source, filePath, { index: matcherless.index, 0: source.slice(matcherless.index, Math.min(source.length, closeIndex + 1)) }, {
        ruleId: 'TEST-ASSERT-002',
        severity: 'warn',
        category: 'assertions',
        message: 'expect(...) without a matcher chain detected.',
        remediation: 'Attach a concrete matcher so the assertion is meaningful.',
      });
    }
  }

  const asyncTestRegex = /\b(?:it|test)\s*\([^\n]*async\s*\([^)]*\)\s*=>\s*\{/g;
  let asyncMatch;
  while ((asyncMatch = asyncTestRegex.exec(source)) !== null) {
    const block = source.slice(asyncMatch.index, findTestBlockEnd(asyncMatch.index));
    if (!/await\s+|return\s+|waitFor\s*\(|findBy[A-Z]|resolves|rejects/.test(block)) {
      add(findings, source, filePath, asyncMatch, {
        ruleId: 'TEST-ASYNC-001',
        severity: 'error',
        category: 'async-tests',
        message: 'Async test appears without observable async handling.',
        remediation: 'Await async work or assert with waitFor/findBy/resolves/rejects.',
      });
    }
  }

  const promiseTestRegex = /\b(?:it|test)\s*\([^\n]*=>\s*\{[\s\S]{0,260}?\b(?:Promise\.|fetch\(|supabase\.)/g;
  let promiseMatch;
  while ((promiseMatch = promiseTestRegex.exec(source)) !== null) {
    const block = promiseMatch[0];
    if (!/return\s+|await\s+|done\s*\)/.test(block)) {
      add(findings, source, filePath, promiseMatch, {
        ruleId: 'TEST-ASYNC-002',
        severity: 'warn',
        category: 'async-tests',
        message: 'Promise-based test appears without return/await.',
        remediation: 'Return the promise or await it so the test observes failure correctly.',
      });
    }
  }

  if (/jest\.spyOn\s*\(/.test(source) && !/mockRestore\s*\(|restoreAllMocks\s*\(|afterEach\s*\([^)]*restore/i.test(source)) {
    add(findings, source, filePath, { index: source.search(/jest\.spyOn\s*\(/), 0: 'jest.spyOn(' }, {
      ruleId: 'TEST-MOCK-001',
      severity: 'warn',
      category: 'mocks',
      message: 'jest.spyOn detected without visible restore cleanup.',
      remediation: 'Restore spies in afterEach or call mockRestore directly.',
    });
  }

  if (/jest\.useFakeTimers\s*\(/.test(source) && !/jest\.useRealTimers\s*\(/.test(source)) {
    add(findings, source, filePath, { index: source.search(/jest\.useFakeTimers\s*\(/), 0: 'jest.useFakeTimers(' }, {
      ruleId: 'TEST-TIMER-001',
      severity: 'warn',
      category: 'timers',
      message: 'Fake timers enabled without visible useRealTimers cleanup.',
      remediation: 'Call jest.useRealTimers() in cleanup.',
    });
  }

  const lineCount = source.split(/\r?\n/).length;
  if (executableTestFile && lineCount > 450) {
    add(findings, source, filePath, { index: 0, 0: relativeToRoot(ACTIVE_ROOT, filePath) }, {
      ruleId: 'TEST-SIZE-001',
      severity: 'warn',
      category: 'maintainability',
      message: `Oversized test file detected (${lineCount} lines).`,
      remediation: 'Split large test files into smaller focused suites to improve maintainability.',
      confidence: 'high',
    });
  }
}

function buildCoverageFindings(dirs, testFiles, changedFiles = []) {
  if (!Array.isArray(changedFiles) || changedFiles.length === 0) {
    return [];
  }
  const findings = [];
  const testText = testFiles.map((file) => relativeToRoot(ACTIVE_ROOT, file)).join('\n').toLowerCase();
  for (const dir of dirs || []) {
    const normalizedDir = normalizeDir(dir);
    if (normalizedDir.startsWith('__tests__/')) continue;
    const featureDir = resolveFeatureDir(ACTIVE_ROOT, dir);
    if (!featureDir) continue;
    const relFeatureDir = relativeToRoot(ACTIVE_ROOT, featureDir);
    const featureName = relFeatureDir.replace(/^features\//, '').split('/')[0];
    const featureTestDir = path.join(ACTIVE_ROOT, '__tests__', 'features', featureName);
    if (!fs.existsSync(featureTestDir)) {
      findings.push({
        ruleId: 'TEST-COVERAGE-002',
        severity: 'warn',
        category: 'coverage',
        file: relFeatureDir,
        line: 1,
        message: `Feature ${featureName} has no focused __tests__/features/${featureName} directory.`,
        evidence: relFeatureDir,
        confidence: 'high',
        remediation: 'Add regression coverage for the feature under __tests__/features/<feature>.',
      });
    }
    const serviceFiles = filterFilesByChangedFiles(ACTIVE_ROOT, collectFiles(ACTIVE_ROOT, [`${relFeatureDir}/services`, `${relFeatureDir}/hooks`], { includeTests: true, extensions: TEST_EXTENSIONS }), changedFiles);
    for (const serviceFile of serviceFiles) {
      const baseName = path.basename(serviceFile, path.extname(serviceFile)).toLowerCase();
      if (!baseName) continue;
      if (!testText.includes(baseName)) {
        findings.push({
          ruleId: 'TEST-COVERAGE-001',
          severity: 'warn',
          category: 'coverage',
          file: relativeToRoot(ACTIVE_ROOT, serviceFile),
          line: 1,
          message: `No matching test name signal found for ${path.basename(serviceFile)}.`,
          evidence: relativeToRoot(ACTIVE_ROOT, serviceFile),
          confidence: 'medium',
          remediation: 'Add focused tests for changed services/hooks or document why the file is low risk.',
        });
      }
    }
  }
  return findings;
}

function runSkillTestingQualityAudit(options = {}) {
    const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/testing-quality-audit.skill.json',
    failOn: 'none',
    includeTests: true,
  });

  ACTIVE_ROOT = rootDir;

  if (args.help) {
    printUsage();
    return { exitCode: 0, help: true };
  }

  const changedFiles = resolveChangedFiles(rootDir, args);
  args.changedFiles = changedFiles;
  const testFiles = listTestFiles(rootDir, args.dirs, changedFiles);
  const findings = [];
  testFiles.forEach((filePath) => scanFile(filePath, findings));
  findings.push(...buildCoverageFindings(args.dirs, testFiles, changedFiles));
  const manualReviewQueue = findings.filter((finding) => finding.severity === 'error' || finding.confidence !== 'high');

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'testing-quality-audit',
    title: 'Testing Quality Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue,
    notes: [
      'The audit scans test files plus feature coverage signals inferred from scoped directories.',
      'Coverage findings are intentionally heuristic and should be reviewed against risk and change surface.',
      'Use --changed-files or --changed-files-file to focus this audit on tests and services touched by the patch set.',
    ],
    extraJson: { filesScanned: testFiles.length },
  });

  printSummary('testing-quality-audit', written.payload);
  console.log(`[testing-quality-audit] JSON: ${relativeToRoot(rootDir, written.jsonPath)}`);
  console.log(`[testing-quality-audit] Markdown: ${relativeToRoot(rootDir, written.markdownPath)}`);
  console.log(`[testing-quality-audit] SARIF: ${relativeToRoot(rootDir, written.sarifPath)}`);

  return {
    ...written.payload,
    report: {
      ...written.payload,
      violations: written.payload.findings,
      ruleCatalog: {
        totalRules: RULE_CATALOG.length,
        rules: RULE_CATALOG.map((id) => ({ id })),
      },
    },
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    outputPath: written.jsonPath,
    markdownReportPath: written.markdownPath,
    sarifReportPath: written.sarifPath,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

function main() {
  const result = runSkillTestingQualityAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runSkillTestingQualityAudit,
};

if (require.main === module) {
  main();
}
