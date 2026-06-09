#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function parseArgs(argv) {
  const args = {
    root: path.resolve(__dirname, '..', '..', '..'),
    report: '',
  };
  for (let index = 0; index < argv.length; index += 1) {
    const raw = argv[index];
    if (raw === '--root' && argv[index + 1]) {
      args.root = path.resolve(argv[++index]);
      continue;
    }
    if (raw.startsWith('--root=')) {
      args.root = path.resolve(raw.slice('--root='.length));
      continue;
    }
    if (raw === '--report' && argv[index + 1]) {
      args.report = path.resolve(argv[++index]);
      continue;
    }
    if (raw.startsWith('--report=')) {
      args.report = path.resolve(raw.slice('--report='.length));
    }
  }
  return args;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function normalizeRules(payload) {
  return Array.from(new Set((payload.findings || []).map((finding) => String(finding.ruleId || '')))).sort();
}

function assertExactRules(payload, expected) {
  const actual = normalizeRules(payload);
  const normalizedExpected = [...expected].sort();
  if (JSON.stringify(actual) !== JSON.stringify(normalizedExpected)) {
    throw new Error(`expected rules ${normalizedExpected.join(', ')} but received ${actual.join(', ')}`);
  }
}

function runContract(name, command, expectedExitCodes, assertionFn, results, options = {}) {
  const proc = spawnSync(command[0], command.slice(1), {
    cwd: options.cwd || process.cwd(),
    encoding: 'utf8',
    stdio: 'pipe',
  });
  const exitCode = Number(proc.status === null ? 1 : proc.status);
  let assertionError = '';
  try {
    assertionFn(proc);
  } catch (error) {
    assertionError = String(error && error.message ? error.message : error);
  }
  const ok = expectedExitCodes.includes(exitCode) && !assertionError;
  results.push({
    name,
    command: command.join(' '),
    exitCode,
    expectedExitCodes,
    ok,
    stdoutTail: String(proc.stdout || '').trim().slice(-1200),
    stderrTail: `${String(proc.stderr || '').trim().slice(-1200)}${assertionError ? `\nASSERT: ${assertionError}` : ''}`.trim(),
  });
}

function runFixtureContracts(options = {}) {
  const suiteRoot = path.resolve(options.root || path.join(__dirname, '..', '..', '..'));
  const fixtureRoot = path.join(suiteRoot, '.agents', 'skills', 'tests', 'fixtures', 'mini-repo');
  const tmpDir = path.join(fixtureRoot, '.tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const results = [];

  const designOutput = path.join(tmpDir, 'design.json');
  runContract(
    'fixture-design-rules',
    ['node', path.join(suiteRoot, '.agents', 'skills', 'design-system-compat-auditor', 'scripts', 'run_design_system_audit.js'), '--mode=report', '--root', fixtureRoot, '--dirs', 'features/fixture/screens', '--output', '.tmp/design.json', '--fail-on=none'],
    [0],
    () => {
      const payload = readJson(designOutput);
      assertExactRules(payload, ['DS-FORM-001', 'DS-IMPORT-001', 'DS-IMPORT-002', 'DS-TEMPLATE-003', 'DS-TEMPLATE-004']);
    },
    results,
    { cwd: suiteRoot }
  );

  const designFixOutput = path.join(tmpDir, 'design-fix.json');
  const designFixPlan = path.join(tmpDir, 'design-fix.fixes.json');
  runContract(
    'fixture-design-fix-plan',
    ['node', path.join(suiteRoot, '.agents', 'skills', 'design-system-compat-auditor', 'scripts', 'run_design_system_audit.js'), '--mode=report', '--root', fixtureRoot, '--dirs', 'features/fixture/screens', '--output', '.tmp/design-fix.json', '--fail-on=none', '--emit-fix-plan=.tmp/design-fix.fixes.json'],
    [0],
    () => {
      const payload = readJson(designFixOutput);
      const fixPlan = readJson(designFixPlan);
      const fixRuleIds = Array.from(new Set((fixPlan.fixes || []).map((item) => item.ruleId))).sort();
      if (!fixRuleIds.includes('DS-IMPORT-001') || !fixRuleIds.includes('DS-TEMPLATE-004') || !fixRuleIds.includes('DS-FORM-001')) {
        throw new Error(`design fix plan is missing expected safe fixes: ${fixRuleIds.join(', ')}`);
      }
      const conflictingScreenFixes = (fixPlan.fixes || []).filter((item) => item.search === 'design-system-v2/components/screen/Screen');
      if (conflictingScreenFixes.length !== 1 || conflictingScreenFixes[0].ruleId !== 'DS-IMPORT-001') {
        throw new Error('design fix plan did not collapse conflicting screen import fixes to the canonical ownership fix.');
      }
      if ((fixPlan.conflicts || []).length !== 1 || fixPlan.conflicts[0].keptRuleId !== 'DS-IMPORT-001' || fixPlan.conflicts[0].droppedRuleId !== 'DS-IMPORT-002') {
        throw new Error('design fix plan did not persist the expected fix conflict metadata.');
      }
      if ((payload.fixConflicts || []).length !== 1) {
        throw new Error('design report did not persist fix conflict metadata.');
      }
      if (payload.fixPlanPath !== '.tmp/design-fix.fixes.json') {
        throw new Error('design report did not persist fixPlanPath.');
      }
    },
    results,
    { cwd: suiteRoot }
  );

  const dataOutput = path.join(tmpDir, 'data.json');
  runContract(
    'fixture-data-rules',
    ['node', path.join(suiteRoot, '.agents', 'skills', 'data-integrity-audit', 'scripts', 'run_data_integrity_audit.js'), '--root', fixtureRoot, '--dirs', 'features/fixture/services/data.ts', '--output', '.tmp/data.json', '--fail-on=none'],
    [0, 2],
    () => {
      const payload = readJson(dataOutput);
      assertExactRules(payload, ['DATA-PARSEINT-001', 'DATA-SQL-CONCAT-001']);
    },
    results,
    { cwd: suiteRoot }
  );

  const dataFixOutput = path.join(tmpDir, 'data-fix.json');
  const dataFixPlan = path.join(tmpDir, 'data-fix.fixes.json');
  runContract(
    'fixture-data-fix-plan',
    ['node', path.join(suiteRoot, '.agents', 'skills', 'data-integrity-audit', 'scripts', 'run_data_integrity_audit.js'), '--root', fixtureRoot, '--dirs', 'features/fixture/services/data.ts', '--output', '.tmp/data-fix.json', '--fail-on=none', '--emit-fix-plan=.tmp/data-fix.fixes.json'],
    [0, 2],
    () => {
      const payload = readJson(dataFixOutput);
      const fixPlan = readJson(dataFixPlan);
      const parseIntFix = (fixPlan.fixes || []).find((item) => item.ruleId === 'DATA-PARSEINT-001');
      if (!parseIntFix || parseIntFix.automationLevel !== 'safe' || !String(parseIntFix.replacement || '').includes(', 10)')) {
        throw new Error('data fix plan did not emit the safe parseInt radix replacement.');
      }
      if (payload.fixPlanPath !== '.tmp/data-fix.fixes.json') {
        throw new Error('data report did not persist fixPlanPath.');
      }
    },
    results,
    { cwd: suiteRoot }
  );

  const dataSuppressedOutput = path.join(tmpDir, 'data-suppressed.json');
  const dataSuppressionLedger = path.join(tmpDir, 'data-suppression-ledger.json');
  runContract(
    'fixture-data-suppressions',
    ['node', path.join(suiteRoot, '.agents', 'skills', 'data-integrity-audit', 'scripts', 'run_data_integrity_audit.js'), '--root', fixtureRoot, '--dirs', 'features/fixture/services/data.ts', '--output', '.tmp/data-suppressed.json', '--fail-on=none', '--suppressions=.audit-suppressions.valid.json', '--suppression-ledger-out=.tmp/data-suppression-ledger.json'],
    [0, 2],
    () => {
      const payload = readJson(dataSuppressedOutput);
      const ledger = readJson(dataSuppressionLedger);
      assertExactRules(payload, ['DATA-SQL-CONCAT-001']);
      if ((payload.suppressedFindings || []).length !== 1 || payload.suppressionSummary?.suppressedCount !== 1) {
        throw new Error('valid suppression did not remove exactly one finding.');
      }
      if ((ledger.matches || []).length !== 1) {
        throw new Error('suppression ledger did not record the single match.');
      }
    },
    results,
    { cwd: suiteRoot }
  );

  const dataInvalidOutput = path.join(tmpDir, 'data-invalid-suppression.json');
  runContract(
    'fixture-data-invalid-suppressions',
    ['node', path.join(suiteRoot, '.agents', 'skills', 'data-integrity-audit', 'scripts', 'run_data_integrity_audit.js'), '--root', fixtureRoot, '--dirs', 'features/fixture/services/data.ts', '--output', '.tmp/data-invalid-suppression.json', '--fail-on=none', '--suppressions=.audit-suppressions.invalid.json', '--strict-suppressions=true'],
    [2],
    () => {
      const payload = readJson(dataInvalidOutput);
      if (!payload.suppressionSummary || payload.suppressionSummary.issueCount < 2) {
        throw new Error('invalid suppression contract did not surface governance issues.');
      }
    },
    results,
    { cwd: suiteRoot }
  );

  const testingOutput = path.join(tmpDir, 'testing.json');
  runContract(
    'fixture-testing-rules',
    ['node', path.join(suiteRoot, '.agents', 'skills', 'testing-quality-audit', 'scripts', 'run_testing_quality_audit.js'), '--root', fixtureRoot, '--dirs', '__tests__/features/fixture', '--output', '.tmp/testing.json', '--fail-on=none'],
    [0, 2],
    () => {
      const payload = readJson(testingOutput);
      assertExactRules(payload, ['TEST-ONLY-001', 'TEST-SKIP-001']);
    },
    results,
    { cwd: suiteRoot }
  );

  const performanceOutput = path.join(tmpDir, 'performance.json');
  runContract(
    'fixture-performance-rules',
    ['node', path.join(suiteRoot, '.agents', 'skills', 'performance-audit', 'scripts', 'run_performance_audit.js'), '--root', fixtureRoot, '--dirs', 'features/fixture/components', '--output', '.tmp/performance.json', '--fail-on=none'],
    [0, 2],
    () => {
      const payload = readJson(performanceOutput);
      assertExactRules(payload, ['PERF-LIST-002', 'PERF-LIST-003']);
    },
    results,
    { cwd: suiteRoot }
  );

  const reportPath = options.report || path.join(tmpDir, 'fixture-contract-report.json');
  fs.writeFileSync(reportPath, `${JSON.stringify({ generatedAt: new Date().toISOString(), suiteRoot, fixtureRoot, results }, null, 2)}\n`, 'utf8');
  return {
    exitCode: results.every((item) => item.ok) ? 0 : 1,
    results,
    reportPath,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const result = runFixtureContracts({ root: args.root, report: args.report });
  result.results.forEach((item) => {
    console.log(`${item.ok ? 'PASS' : 'FAIL'} ${item.name} exit=${item.exitCode}`);
  });
  console.log(`Fixture report: ${result.reportPath}`);
  process.exit(result.exitCode || 0);
}

module.exports = {
  runFixtureContracts,
};

if (require.main === module) {
  main();
}
