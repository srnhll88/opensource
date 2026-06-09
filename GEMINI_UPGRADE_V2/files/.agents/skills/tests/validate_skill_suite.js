#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { runAuditTriage, resolveFeatureSelection } = require('../audit-triage-orchestrator/scripts/run_audit_triage');
const { runFeatureShipReadiness } = require('../feature-ship-readiness/scripts/run_feature_ship_readiness');
const { runFeatureMigrationSyncAudit } = require('../feature-security-audit/scripts/run_feature_migration_sync_audit');
const { runScreenSystemMigrationSummary } = require('../screen-system-migrator/scripts/summarize_screen_migration');

function parseArgs(argv) {
  const args = {
    root: path.resolve(__dirname, '..', '..', '..'),
    feature: '',
  };
  for (let index = 0; index < argv.length; index += 1) {
    const raw = argv[index];
    if (raw === '--root' && argv[index + 1]) {
      args.root = path.resolve(argv[index + 1]);
      index += 1;
      continue;
    }
    if (raw.startsWith('--root=')) {
      args.root = path.resolve(raw.slice('--root='.length));
      continue;
    }
    if (raw === '--feature' && argv[index + 1]) {
      args.feature = argv[index + 1];
      index += 1;
      continue;
    }
    if (raw.startsWith('--feature=')) {
      args.feature = raw.slice('--feature='.length);
    }
  }
  return args;
}

function hasRepoContext(root) {
  return fs.existsSync(path.join(root, 'features')) && fs.existsSync(path.join(root, 'design-system-v2')) && fs.existsSync(path.join(root, 'database'));
}

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (_error) {
    return null;
  }
}

function findFirstSourceFile(dirPath) {
  if (!fs.existsSync(dirPath)) return '';
  const stack = [dirPath];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
        continue;
      }
      if (entry.isFile() && /\.(?:ts|tsx|js|jsx)$/.test(entry.name)) {
        return fullPath;
      }
    }
  }
  return '';
}

function listExecutableSkillDirs(root) {
  const skillsRoot = path.join(root, '.agents', 'skills');
  return fs.readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => !name.startsWith('_') && name !== 'tests')
    .sort();
}

function readFrontmatterName(filePath) {
  try {
    const source = fs.readFileSync(filePath, 'utf8');
    const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!match) return '';
    const nameMatch = match[1].match(/^name:\s*(.+)$/m);
    return nameMatch ? String(nameMatch[1]).trim() : '';
  } catch (_error) {
    return '';
  }
}
const args = parseArgs(process.argv.slice(2));
const ROOT = args.root;
if (!hasRepoContext(ROOT)) {
  console.error('[skills:validate] This validator must run against a real app repo root.');
  console.error(`[skills:validate] Missing expected directories under ${ROOT}: features/, design-system-v2/, or database/.`);
  console.error('[skills:validate] Example: node .agents/skills/tests/validate_skill_suite.js --root /path/to/repo');
  process.exit(1);
}

const featureDirs = fs.existsSync(path.join(ROOT, 'features'))
  ? fs.readdirSync(path.join(ROOT, 'features'), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()
  : [];
const feature = args.feature || (featureDirs.includes('planner') ? 'planner' : featureDirs.includes('books') ? 'books' : featureDirs[0] || '');
if (!feature) {
  console.error('[skills:validate] No feature directories were found under features/.');
  process.exit(1);
}

const tmpDir = path.join(ROOT, '.tmp', 'skills-smoke');
fs.mkdirSync(tmpDir, { recursive: true });

const commands = [
  ['accessibility', ['node', '.agents/skills/accessibility-audit/scripts/run_accessibility_audit.js', `--feature=${feature}`, '--fail-on=none', `--output=${path.relative(ROOT, path.join(tmpDir, 'accessibility.json'))}`], [0]],
  ['data', ['node', '.agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js', `--feature=${feature}`, '--fail-on=none', `--output=${path.relative(ROOT, path.join(tmpDir, 'data.json'))}`], [0]],
  ['i18n', ['node', '.agents/skills/i18n-audit/scripts/run_i18n_audit.js', `--feature=${feature}`, '--fail-on=none', `--output=${path.relative(ROOT, path.join(tmpDir, 'i18n.json'))}`], [0]],
  ['offline-sync', ['node', '.agents/skills/offline-sync-audit/scripts/run_offline_sync_audit.js', `--feature=${feature}`, '--fail-on=none', `--output=${path.relative(ROOT, path.join(tmpDir, 'sync.json'))}`], [0]],
  ['testing', ['node', '.agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js', `--feature=${feature}`, '--fail-on=none', `--output=${path.relative(ROOT, path.join(tmpDir, 'testing.json'))}`], [0]],
  ['performance', ['node', '.agents/skills/performance-audit/scripts/run_performance_audit.js', `--feature=${feature}`, '--fail-on=none', `--output=${path.relative(ROOT, path.join(tmpDir, 'performance.json'))}`], [0]],
  ['ui', ['node', '.agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js', '--mode=report', `--dirs=features/${feature}`, '--fail-on=none', `--output=${path.relative(ROOT, path.join(tmpDir, 'ui.json'))}`], [0]],
  ['security', ['node', '.agents/skills/feature-security-audit/scripts/run_feature_security_audit.js', `--feature=${feature}`, `--report-dir=${path.relative(ROOT, path.join(tmpDir, 'security'))}`], [0, 2]],
  ['sync-parity', ['node', '.agents/skills/feature-security-audit/scripts/run_feature_migration_sync_audit.js', `--feature=${feature}`, `--output=${path.relative(ROOT, path.join(tmpDir, 'sync-parity.json'))}`], [0, 2]],
  ['triage', ['node', '.agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js', `--dirs=features/${feature}`, `--output=${path.relative(ROOT, path.join(tmpDir, 'triage.json'))}`], [0, 2]],
  ['readiness', ['node', '.agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js', `--feature=${feature}`, '--run-audits', '--run-sync-audit', `--output=${path.relative(ROOT, path.join(tmpDir, 'readiness.json'))}`], [0, 2]],
  ['screen-system', ['node', '.agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js', `--feature=${feature}`, `--output=${path.relative(ROOT, path.join(tmpDir, 'screen-system.json'))}`], [0]],
  ['deep-audit', ['node', '.agents/skills/feature-deep-audit/scripts/run_deep_scanner.js', `--feature=${feature}`, `--output=${path.relative(ROOT, path.join(tmpDir, 'deep.json'))}`], [0, 2]],
];

const results = [];
for (const [name, command, validExitCodes] of commands) {
  const proc = spawnSync(command[0], command.slice(1), { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' });
  const exitCode = Number(proc.status === null ? 1 : proc.status);
  results.push({
    name,
    command: command.join(' '),
    exitCode,
    validExitCodes,
    ok: validExitCodes.includes(exitCode),
    stdoutTail: String(proc.stdout || '').trim().slice(-1200),
    stderrTail: String(proc.stderr || '').trim().slice(-1200),
  });
}

const featureSourceFile = findFirstSourceFile(path.join(ROOT, 'features', feature));
const featureSourceRel = featureSourceFile ? path.relative(ROOT, featureSourceFile).replace(/\\/g, '/') : '';

function pushInlineContractResult(name, validExitCodes, runnerFn) {
  let exitCode = 0;
  let stdoutTail = '';
  let stderrTail = '';
  let assertionError = '';
  try {
    const result = runnerFn() || {};
    exitCode = Number(result.exitCode === undefined ? 0 : result.exitCode);
    stdoutTail = String(result.stdoutTail || '').trim().slice(-1200);
    stderrTail = String(result.stderrTail || '').trim().slice(-1200);
  } catch (error) {
    assertionError = String(error && error.message ? error.message : error);
    exitCode = 1;
  }
  results.push({
    name,
    command: '[inline contract]',
    exitCode,
    validExitCodes,
    ok: validExitCodes.includes(exitCode) && !assertionError,
    stdoutTail,
    stderrTail: `${stderrTail}${assertionError ? `\nASSERT: ${assertionError}` : ''}`.trim(),
  });
}

function pushContractResult(name, command, validExitCodes, assertionFn) {
  const proc = spawnSync(command[0], command.slice(1), { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' });
  const exitCode = Number(proc.status === null ? 1 : proc.status);
  let assertionError = '';
  try {
    if (typeof assertionFn === 'function') assertionFn(proc);
  } catch (error) {
    assertionError = String(error && error.message ? error.message : error);
  }
  results.push({
    name,
    command: command.join(' '),
    exitCode,
    validExitCodes,
    ok: validExitCodes.includes(exitCode) && !assertionError,
    stdoutTail: String(proc.stdout || '').trim().slice(-1200),
    stderrTail: `${String(proc.stderr || '').trim().slice(-1200)}${assertionError ? `\nASSERT: ${assertionError}` : ''}`.trim(),
  });
}

function pushSpawnContractResult(name, command, spawnOptions, validExitCodes, assertionFn) {
  const proc = spawnSync(command[0], command.slice(1), {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: 'pipe',
    ...(spawnOptions || {}),
  });
  const exitCode = Number(proc.status === null ? 1 : proc.status);
  let assertionError = '';
  try {
    if (typeof assertionFn === 'function') assertionFn(proc);
  } catch (error) {
    assertionError = String(error && error.message ? error.message : error);
  }
  results.push({
    name,
    command: command.join(' '),
    exitCode,
    validExitCodes,
    ok: validExitCodes.includes(exitCode) && !assertionError,
    stdoutTail: String(proc.stdout || '').trim().slice(-1200),
    stderrTail: `${String(proc.stderr || '').trim().slice(-1200)}${assertionError ? `\nASSERT: ${assertionError}` : ''}`.trim(),
  });
}

if (featureSourceRel) {
  const contractDir = path.join(tmpDir, 'contracts');
  fs.mkdirSync(contractDir, { recursive: true });

  pushInlineContractResult(
    'suite-manifest',
    [0],
    () => {
      const manifestPath = path.join(ROOT, '.agents', 'skills', 'SUITE_MANIFEST.json');
      const manifest = readJsonSafe(manifestPath);
      if (!manifest || !Array.isArray(manifest.skills)) throw new Error('SUITE_MANIFEST.json is missing or invalid.');
      const skillDirs = listExecutableSkillDirs(ROOT);
      const manifestDirs = manifest.skills.map((entry) => entry.id).sort();
      if (skillDirs.join(',') !== manifestDirs.join(',')) throw new Error(`manifest coverage mismatch. expected=${skillDirs.join(',')} actual=${manifestDirs.join(',')}`);
      for (const skillDir of skillDirs) {
        const skillRoot = path.join(ROOT, '.agents', 'skills', skillDir);
        const readmePath = path.join(skillRoot, 'README.md');
        const skillPath = path.join(skillRoot, 'SKILL.md');
        const agentPath = path.join(skillRoot, 'agents', 'openai.yaml');
        if (!fs.existsSync(readmePath)) throw new Error(`${skillDir} is missing README.md`);
        if (!fs.existsSync(skillPath)) throw new Error(`${skillDir} is missing SKILL.md`);
        if (!fs.existsSync(agentPath)) throw new Error(`${skillDir} is missing agents/openai.yaml`);
        if (readFrontmatterName(skillPath) !== skillDir) throw new Error(`${skillDir} frontmatter name drifted from directory name.`);
        const manifestEntry = manifest.skills.find((entry) => entry.id === skillDir);
        if (!manifestEntry) throw new Error(`${skillDir} missing from manifest lookup.`);
        if (manifestEntry.primaryScript) {
          const scriptPath = path.join(ROOT, manifestEntry.primaryScript);
          if (!fs.existsSync(scriptPath)) throw new Error(`${skillDir} primaryScript is missing: ${manifestEntry.primaryScript}`);
        }
      }
      return { exitCode: 0 };
    }
  );


  pushContractResult(
    'rule-catalog-sync',
    ['node', '.agents/skills/tests/sync_rule_catalogs.js', `--root=${ROOT}`, '--check'],
    [0],
    () => {}
  );

  pushContractResult(
    'fixture-contracts',
    ['node', '.agents/skills/tests/run_fixture_contracts.js', `--root=${ROOT}`, `--report=${path.relative(ROOT, path.join(contractDir, 'fixture-contracts.json')).replace(/\\/g, '/')}`],
    [0],
    () => {
      const payload = readJsonSafe(path.join(contractDir, 'fixture-contracts.json'));
      if (!payload || !Array.isArray(payload.results) || payload.results.length < 5) throw new Error('fixture contracts report missing or incomplete.');
      if (payload.results.some((item) => !item.ok)) throw new Error('fixture contracts reported a nested failure.');
    }
  );

  pushContractResult(
    'doc-contracts',
    ['node', '.agents/skills/tests/run_doc_contracts.js', `--root=${ROOT}`, `--report=${path.relative(ROOT, path.join(contractDir, 'doc-contracts.json')).replace(/\\/g, '/')}`],
    [0],
    () => {
      const payload = readJsonSafe(path.join(contractDir, 'doc-contracts.json'));
      if (!payload || !Array.isArray(payload.results) || payload.results.length < 5) throw new Error('doc contracts report missing or incomplete.');
      if (payload.results.some((item) => !item.ok)) throw new Error('doc contracts reported a nested failure.');
    }
  );

  pushContractResult(
    'command-catalog',
    ['node', '.agents/skills/tests/validate_command_catalog.js', `--root=${ROOT}`],
    [0],
    () => {}
  );

  pushContractResult(
    'help-triage',
    ['node', '.agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js', '--help'],
    [0],
    (proc) => {
      if (!String(proc.stdout || '').includes('Usage:')) throw new Error('triage help output missing Usage.');
    }
  );

  const externalCwd = path.join(contractDir, 'outside-cwd');
  const rootOverrideDir = path.join(contractDir, 'root-override');
  fs.mkdirSync(externalCwd, { recursive: true });
  fs.mkdirSync(rootOverrideDir, { recursive: true });

  const rootOverrideContracts = [
    [
      'accessibility-root-override',
      path.join(ROOT, '.agents', 'skills', 'accessibility-audit', 'scripts', 'run_accessibility_audit.js'),
      [`--feature=${feature}`, '--fail-on=none'],
      path.join(rootOverrideDir, 'accessibility.json'),
    ],
    [
      'data-root-override',
      path.join(ROOT, '.agents', 'skills', 'data-integrity-audit', 'scripts', 'run_data_integrity_audit.js'),
      [`--feature=${feature}`, '--fail-on=none'],
      path.join(rootOverrideDir, 'data-integrity.json'),
    ],
    [
      'i18n-root-override',
      path.join(ROOT, '.agents', 'skills', 'i18n-audit', 'scripts', 'run_i18n_audit.js'),
      [`--feature=${feature}`, '--fail-on=none'],
      path.join(rootOverrideDir, 'i18n.json'),
    ],
    [
      'offline-sync-root-override',
      path.join(ROOT, '.agents', 'skills', 'offline-sync-audit', 'scripts', 'run_offline_sync_audit.js'),
      [`--feature=${feature}`, '--fail-on=none'],
      path.join(rootOverrideDir, 'offline-sync.json'),
    ],
    [
      'performance-root-override',
      path.join(ROOT, '.agents', 'skills', 'performance-audit', 'scripts', 'run_performance_audit.js'),
      [`--feature=${feature}`, '--fail-on=none'],
      path.join(rootOverrideDir, 'performance.json'),
    ],
    [
      'testing-root-override',
      path.join(ROOT, '.agents', 'skills', 'testing-quality-audit', 'scripts', 'run_testing_quality_audit.js'),
      [`--feature=${feature}`, '--fail-on=none'],
      path.join(rootOverrideDir, 'testing-quality.json'),
    ],
    [
      'ui-root-override',
      path.join(ROOT, '.agents', 'skills', 'design-system-compat-auditor', 'scripts', 'run_design_system_audit.js'),
      ['--mode=report', `--dirs=features/${feature}`, '--fail-on=none'],
      path.join(rootOverrideDir, 'ui.json'),
    ],
  ];

  for (const [name, scriptPath, baseArgs, outputFile] of rootOverrideContracts) {
    const relOutput = path.relative(ROOT, outputFile).replace(/\\/g, '/');
    pushSpawnContractResult(
      name,
      ['node', scriptPath, ...baseArgs, `--root=${ROOT}`, `--output=${relOutput}`],
      { cwd: externalCwd },
      [0],
      () => {
        if (!fs.existsSync(outputFile)) throw new Error(`${name} did not write its artifact under the provided --root path.`);
        if (!readJsonSafe(outputFile)) throw new Error(`${name} artifact is not parseable JSON.`);
      }
    );
  }

  const triageSummary = path.join(contractDir, 'triage-summary.json');
  const triageArtifacts = path.join(contractDir, 'triage-artifacts');
  pushContractResult(
    'triage-workdir',
    ['node', '.agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js', `--dirs=features/${feature}`, `--changed-files=${featureSourceRel}`, `--output=${path.relative(ROOT, triageSummary).replace(/\\/g, '/')}`, `--work-dir=${path.relative(ROOT, triageArtifacts).replace(/\\/g, '/')}`],
    [0, 2],
    () => {
      const payload = readJsonSafe(triageSummary);
      if (!payload || payload.workDir !== path.relative(ROOT, triageArtifacts).replace(/\\/g, '/')) throw new Error('triage report missing workDir metadata.');
      const childAudit = path.join(triageArtifacts, 'accessibility.json');
      if (!fs.existsSync(childAudit)) throw new Error('triage did not write child audit artifacts into work dir.');
    }
  );

  const triageSpaceSummary = path.join(contractDir, 'triage-space-summary.json');
  const triageSpaceArtifacts = path.join(contractDir, 'triage-space-artifacts');
  pushSpawnContractResult(
    'triage-space-workdir',
    ['node', path.join(ROOT, '.agents', 'skills', 'audit-triage-orchestrator', 'scripts', 'run_audit_triage.js'), '--dirs', `features/${feature}`, '--changed-files', featureSourceRel, '--root', ROOT, '--output', path.relative(ROOT, triageSpaceSummary).replace(/\\/g, '/'), '--work-dir', path.relative(ROOT, triageSpaceArtifacts).replace(/\\/g, '/')],
    { cwd: externalCwd },
    [0, 2],
    () => {
      const payload = readJsonSafe(triageSpaceSummary);
      if (!payload || payload.workDir !== path.relative(ROOT, triageSpaceArtifacts).replace(/\\/g, '/')) throw new Error('triage space-form workDir did not persist correctly.');
      if (payload.featureSelection?.source !== 'dirs-scope') throw new Error('triage space-form run lost feature selection metadata.');
    }
  );

  const securityReportDir = path.join(contractDir, 'security');
  const securityJson = path.join(securityReportDir, `${feature}-security-report.json`);
  pushContractResult(
    'security-changed-files',
    ['node', '.agents/skills/feature-security-audit/scripts/run_feature_security_audit.js', `--feature=${feature}`, `--changed-files=${featureSourceRel}`, `--report-dir=${path.relative(ROOT, securityReportDir).replace(/\\/g, '/')}`],
    [0, 2],
    () => {
      const payload = readJsonSafe(securityJson);
      if (!payload || !Array.isArray(payload.changedFiles) || payload.changedFiles[0] !== featureSourceRel) throw new Error('security audit did not persist changed-files metadata.');
    }
  );

  const deepOutput = path.join(contractDir, 'deep.json');
  pushContractResult(
    'deep-changed-files',
    ['node', '.agents/skills/feature-deep-audit/scripts/run_deep_scanner.js', `--feature=${feature}`, `--changed-files=${featureSourceRel}`, `--output=${path.relative(ROOT, deepOutput).replace(/\\/g, '/')}`, '--fail-on=none'],
    [0, 2],
    () => {
      const payload = readJsonSafe(deepOutput);
      if (!payload || !Array.isArray(payload.options?.changedFiles) || payload.options.changedFiles[0] !== featureSourceRel) throw new Error('deep audit did not persist changed-files metadata.');
    }
  );

  const screenOutput = path.join(contractDir, 'screen.json');
  pushContractResult(
    'screen-focus-changed',
    ['node', '.agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js', `--feature=${feature}`, `--changed-files=${featureSourceRel}`, '--focus-changed-only', `--output=${path.relative(ROOT, screenOutput).replace(/\\/g, '/')}`],
    [0],
    () => {
      const payload = readJsonSafe(screenOutput);
      if (!payload || !String(payload.focusMode || '').startsWith('changed')) throw new Error('screen-system focus mode missing changed scope.');
    }
  );

  pushInlineContractResult(
    'deep-import-safe',
    [0],
    () => {
      const deepModule = require(path.join(ROOT, '.agents', 'skills', 'feature-deep-audit', 'scripts', 'run_deep_scanner.js'));
      if (!deepModule || typeof deepModule.runFeatureDeepAudit !== 'function') throw new Error('feature-deep-audit module import is not safe or did not export runFeatureDeepAudit.');
      return { exitCode: 0 };
    }
  );

  const deepBaseOutput = path.relative(ROOT, path.join(contractDir, 'deep-base-output')).replace(/\\/g, '/');
  pushInlineContractResult(
    'deep-base-output',
    [0, 2],
    () => {
      const deepModule = require(path.join(ROOT, '.agents', 'skills', 'feature-deep-audit', 'scripts', 'run_deep_scanner.js'));
      const result = deepModule.runFeatureDeepAudit({
        rootDir: ROOT,
        argv: [`--feature=${feature}`, `--output=${deepBaseOutput}`, '--fail-on=none'],
      });
      if (!String(result.outputPath || '').endsWith('.json')) throw new Error('deep audit did not normalize base output to .json.');
      if (!fs.existsSync(result.outputPath)) throw new Error('deep audit JSON artifact missing for base output.');
      if (!fs.existsSync(result.markdownPath || result.markdownReportPath)) throw new Error('deep audit Markdown artifact missing for base output.');
      if (!readJsonSafe(result.outputPath)) throw new Error('deep audit JSON artifact is not parseable.');
      return { exitCode: result.exitCode };
    }
  );

  const deepSpaceOutput = path.join(contractDir, 'deep-space.json');
  const deepSpaceReportDir = path.join(contractDir, 'deep-space-reports');
  pushSpawnContractResult(
    'deep-space-args',
    ['node', path.join(ROOT, '.agents', 'skills', 'feature-deep-audit', 'scripts', 'run_deep_scanner.js'), '--feature-dir', `features/${feature}`, '--report-dir', path.relative(ROOT, deepSpaceReportDir).replace(/\\/g, '/'), '--output', path.relative(ROOT, deepSpaceOutput).replace(/\\/g, '/'), '--fail-on', 'none', '--changed-files', featureSourceRel, '--root', ROOT],
    { cwd: externalCwd },
    [0, 2],
    () => {
      const payload = readJsonSafe(deepSpaceOutput);
      if (!payload || payload.reportVersion !== '2.5.0') throw new Error('deep audit space-form run missing reportVersion.');
      if (payload.feature !== feature || payload.featureSource !== 'feature-dir-arg') throw new Error('deep audit space-form run did not preserve feature-dir inference metadata.');
      if (!payload.documentationPaths?.skillContract || !payload.documentationPaths?.operatingPlaybook) throw new Error('deep audit space-form run missing documentationPaths metadata.');
    }
  );

  const triageFailureOutput = path.join(contractDir, 'triage-run-failure.json');
  pushInlineContractResult(
    'triage-run-failure',
    [1],
    () => {
      const result = runAuditTriage({
        rootDir: ROOT,
        argv: [`--dirs=features/${feature}`, '--only=accessibility', `--output=${path.relative(ROOT, triageFailureOutput).replace(/\\/g, '/')}`],
        runAuditImpl: () => ({
          auditId: 'accessibility',
          skill: 'accessibility-audit',
          command: 'node .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js --dirs=fake',
          exitCode: 1,
          stdout: '',
          stderr: 'simulated triage child failure',
          payload: null,
          outputPaths: {},
        }),
      });
      const payload = readJsonSafe(triageFailureOutput);
      if (!payload || !Array.isArray(payload.runFailures) || payload.runFailures.length !== 1) throw new Error('triage did not persist runFailures metadata.');
      if (payload.runFailures[0].auditId !== 'accessibility') throw new Error('triage runFailures metadata lost audit id.');
      if (result.exitCode !== 1) throw new Error('triage did not propagate child execution failure as exit=1.');
      return { exitCode: result.exitCode };
    }
  );

  pushInlineContractResult(
    'triage-changed-files-inference',
    [0],
    () => {
      let capturedFeature = '';
      const triageChangedOutput = path.relative(ROOT, path.join(contractDir, 'triage-changed-feature.json')).replace(/\\/g, '/');
      const result = runAuditTriage({
        rootDir: ROOT,
        argv: [`--changed-files=${featureSourceRel}`, '--only=deep-audit', `--output=${triageChangedOutput}`],
        runAuditImpl: (_rootDir, _workDir, auditId, _args, featureName) => {
          capturedFeature = featureName;
          return {
            auditId,
            skill: 'feature-deep-audit',
            command: 'node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature=<inferred>',
            exitCode: 0,
            stdout: '',
            stderr: '',
            payload: { findings: [], summary: { filesScanned: 0 } },
            outputPaths: {},
          };
        },
      });
      const payload = readJsonSafe(path.join(ROOT, triageChangedOutput));
      if (capturedFeature !== feature) throw new Error('triage did not infer feature from changed-files scope.');
      if (!payload || payload.featureSelection?.source !== 'changed-files') throw new Error('triage report did not persist changed-files feature selection metadata.');
      return { exitCode: result.exitCode };
    }
  );

  const readinessAuditOutput = path.join(contractDir, 'readiness-audit-blockers.json');
  pushInlineContractResult(
    'readiness-audit-blockers',
    [2],
    () => {
      const result = runFeatureShipReadiness({
        rootDir: ROOT,
        argv: [`--feature=${feature}`, '--run-audits', `--output=${path.relative(ROOT, readinessAuditOutput).replace(/\\/g, '/')}`],
        runNodeScriptImpl: () => ({ status: 2, stdout: '', stderr: 'simulated audit blockers' }),
      });
      const check = result.report?.checks?.find((item) => item.id === 'auditSuite');
      if (!check || check.status !== 'fail' || check.meta?.blocking !== true) throw new Error('readiness did not mark auditSuite blockers as fail.');
      if (result.report?.meta?.overallStatus !== 'fail') throw new Error('readiness overallStatus did not fail on audit blockers.');
      return { exitCode: result.exitCode };
    }
  );

  const readinessSyncOutput = path.join(contractDir, 'readiness-sync-blockers.json');
  pushInlineContractResult(
    'readiness-sync-blockers',
    [2],
    () => {
      const result = runFeatureShipReadiness({
        rootDir: ROOT,
        argv: [`--feature=${feature}`, '--run-sync-audit', `--output=${path.relative(ROOT, readinessSyncOutput).replace(/\\/g, '/')}`],
        runNodeScriptImpl: () => ({ status: 2, stdout: '', stderr: 'simulated sync blockers' }),
      });
      const check = result.report?.checks?.find((item) => item.id === 'featureMigrationSyncAudit');
      if (!check || check.status !== 'fail' || check.meta?.blocking !== true) throw new Error('readiness did not mark sync blockers as fail.');
      if (result.report?.meta?.overallStatus !== 'fail') throw new Error('readiness overallStatus did not fail on sync blockers.');
      return { exitCode: result.exitCode };
    }
  );

  const readinessSelectionOutput = path.join(contractDir, 'readiness-selection.json');
  pushInlineContractResult(
    'readiness-selection',
    [0, 2],
    () => {
      const result = runFeatureShipReadiness({
        rootDir: ROOT,
        argv: [`--feature=${feature}`, `--output=${path.relative(ROOT, readinessSelectionOutput).replace(/\\/g, '/')}`],
      });
      const required = result.report?.auditSelection?.required || [];
      const requiredIds = required.map((item) => item.id);
      const signals = result.report?.auditSelection?.signals || {};
      const checks = result.report?.checks || [];
      const hasSchema = checks.some((item) => item.id === 'featureSchema' && item.status === 'pass');
      const hasSyncRules = checks.some((item) => item.id === 'syncRules' && item.status === 'pass');
      const shouldSelectDeepAudit = Boolean((hasSchema || hasSyncRules || signals.hasDataLayer) && (signals.hasServices || signals.hasHooks || signals.hasDirectSupabase || signals.hasPowerSync || hasSchema || hasSyncRules));
      if (shouldSelectDeepAudit && !requiredIds.includes('deep-audit')) throw new Error('readiness did not require deep-audit for a data-bearing service/sync feature.');
      if (signals.hasUiSurface && !checks.some((item) => item.id === 'screenMigrationDoc')) throw new Error('readiness did not emit a screenMigrationDoc check for a UI feature.');
      if (signals.hasUiSurface && result.report?.meta?.screenMigrationDoc && !checks.some((item) => item.id === 'screenMigrationDoc' && item.status === 'pass')) throw new Error('readiness lost the screen migration doc pass state in checks.');
      if (shouldSelectDeepAudit && !(result.report?.recommendedCommands || []).some((command) => command.includes('run_deep_scanner.js'))) throw new Error('readiness did not recommend the deep audit command when deep-audit was required.');
      if (signals.hasUiSurface && !(result.report?.recommendedCommands || []).some((command) => command.includes('summarize_screen_migration.js'))) throw new Error('readiness did not recommend the screen migration summary command for a UI feature.');
      return { exitCode: result.exitCode };
    }
  );

  const readinessSpaceOutput = path.join(contractDir, 'readiness-space.json');
  pushSpawnContractResult(
    'readiness-space-args',
    ['node', path.join(ROOT, '.agents', 'skills', 'feature-ship-readiness', 'scripts', 'run_feature_ship_readiness.js'), '--feature', feature, '--output', path.relative(ROOT, readinessSpaceOutput).replace(/\\/g, '/'), '--changed-files', featureSourceRel, '--root', ROOT],
    { cwd: externalCwd },
    [0, 2],
    () => {
      const payload = readJsonSafe(readinessSpaceOutput);
      if (!payload || payload.reportVersion !== '2.5.0') throw new Error('readiness space-form run missing reportVersion.');
      if (payload.meta?.featureName !== feature || payload.meta?.featureSource !== 'feature-arg') throw new Error('readiness space-form run lost feature metadata.');
      if (!payload.documentationPaths?.skillContract || !payload.documentationPaths?.operatingPlaybook) throw new Error('readiness space-form run missing documentationPaths metadata.');
    }
  );

  const readinessChangedOutput = path.join(contractDir, 'readiness-changed-files.json');
  pushInlineContractResult(
    'readiness-changed-files-inference',
    [0, 2],
    () => {
      const result = runFeatureShipReadiness({
        rootDir: ROOT,
        argv: [`--changed-files=${featureSourceRel}`, `--output=${path.relative(ROOT, readinessChangedOutput).replace(/\\/g, '/')}`],
      });
      if (result.report?.meta?.featureName !== feature) throw new Error('readiness did not infer feature from changed-files scope.');
      if (result.report?.meta?.featureSource !== 'changed-files') throw new Error('readiness did not persist changed-files feature source.');
      return { exitCode: result.exitCode };
    }
  );

  const syncBaseOutput = path.relative(ROOT, path.join(contractDir, 'sync-base-output')).replace(/\\/g, '/');
  pushInlineContractResult(
    'sync-base-output',
    [0, 2],
    () => {
      const result = runFeatureMigrationSyncAudit({
        rootDir: ROOT,
        argv: [`--feature=${feature}`, `--output=${syncBaseOutput}`],
      });
      if (!String(result.outputPath || '').endsWith('.json')) throw new Error('sync audit did not normalize base output to .json.');
      if (!fs.existsSync(result.outputPath)) throw new Error('sync audit JSON artifact missing for base output.');
      if (!fs.existsSync(result.markdownPath)) throw new Error('sync audit Markdown artifact missing for base output.');
      if (!readJsonSafe(result.outputPath)) throw new Error('sync audit JSON artifact is not parseable.');
      return { exitCode: result.exitCode };
    }
  );

  const syncFeatureDirOutput = path.join(contractDir, 'sync-featuredir.json');
  pushSpawnContractResult(
    'sync-featuredir-inference',
    ['node', path.join(ROOT, '.agents', 'skills', 'feature-security-audit', 'scripts', 'run_feature_migration_sync_audit.js'), '--feature-dir', `features/${feature}`, '--output', path.relative(ROOT, syncFeatureDirOutput).replace(/\\/g, '/'), '--root', ROOT],
    { cwd: externalCwd },
    [0, 2],
    () => {
      const payload = readJsonSafe(syncFeatureDirOutput);
      if (!payload || payload.reportVersion !== '2.5.0') throw new Error('sync audit feature-dir run missing reportVersion.');
      if (payload.feature !== feature || payload.featureSource !== 'feature-dir-arg') throw new Error('sync audit did not infer feature from --feature-dir.');
      if (!payload.summary || typeof payload.summary.issueCount !== 'number') throw new Error('sync audit did not emit structured summary metadata.');
      if (!payload.documentationPaths?.skillContract || !payload.documentationPaths?.operatingPlaybook) throw new Error('sync audit feature-dir run missing documentationPaths metadata.');
    }
  );

  const screenBaseOutput = path.relative(ROOT, path.join(contractDir, 'screen-base-output')).replace(/\\/g, '/');
  pushInlineContractResult(
    'screen-base-output',
    [0],
    () => {
      const result = runScreenSystemMigrationSummary({
        rootDir: ROOT,
        argv: [`--feature=${feature}`, `--output=${screenBaseOutput}`],
      });
      if (!String(result.outputPath || '').endsWith('.json')) throw new Error('screen-system summary did not normalize base output to .json.');
      if (!fs.existsSync(result.outputPath)) throw new Error('screen-system JSON artifact missing for base output.');
      if (!fs.existsSync(result.markdownReportPath)) throw new Error('screen-system Markdown artifact missing for base output.');
      if (!readJsonSafe(result.outputPath)) throw new Error('screen-system JSON artifact is not parseable.');
      return { exitCode: result.exitCode };
    }
  );

  const screenSpaceOutput = path.join(contractDir, 'screen-space.json');
  pushSpawnContractResult(
    'screen-space-args',
    ['node', path.join(ROOT, '.agents', 'skills', 'screen-system-migrator', 'scripts', 'summarize_screen_migration.js'), '--feature-dir', `features/${feature}`, '--limit', '5', '--changed-files', featureSourceRel, '--focus-changed-only', '--output', path.relative(ROOT, screenSpaceOutput).replace(/\\/g, '/'), '--root', ROOT],
    { cwd: externalCwd },
    [0],
    () => {
      const payload = readJsonSafe(screenSpaceOutput);
      if (!payload || payload.reportVersion !== '2.5.0') throw new Error('screen-system space-form run missing reportVersion.');
      if (payload.feature !== feature || payload.featureSource !== 'feature-dir-arg') throw new Error('screen-system space-form run lost feature-dir metadata.');
      if (!String(payload.focusMode || '').startsWith('changed')) throw new Error('screen-system space-form run lost changed-only focus mode.');
      if (!payload.documentationPaths?.skillContract || !payload.documentationPaths?.operatingPlaybook) throw new Error('screen-system space-form run missing documentationPaths metadata.');
    }
  );

  const screenChangedOutput = path.join(contractDir, 'screen-changed-files.json');
  pushInlineContractResult(
    'screen-changed-files-inference',
    [0],
    () => {
      const result = runScreenSystemMigrationSummary({
        rootDir: ROOT,
        argv: [`--changed-files=${featureSourceRel}`, `--output=${path.relative(ROOT, screenChangedOutput).replace(/\\/g, '/')}`],
      });
      if (result.payload?.feature !== feature) throw new Error('screen-system did not infer feature from changed-files scope.');
      if (result.payload?.featureSource !== 'changed-files') throw new Error('screen-system did not persist changed-files feature source.');
      return { exitCode: result.exitCode };
    }
  );
}

const outputPath = path.join(tmpDir, 'skill-suite-validation.json');
fs.writeFileSync(outputPath, `${JSON.stringify({ generatedAt: new Date().toISOString(), root: ROOT, feature, results }, null, 2)}\n`, 'utf8');
results.forEach((result) => {
  console.log(`${result.ok ? 'PASS' : 'FAIL'} ${result.name} exit=${result.exitCode}`);
});
const failures = results.filter((result) => !result.ok);
if (failures.length > 0) {
  console.error(`Validation failures: ${failures.map((item) => item.name).join(', ')}`);
  console.error(`Validation report: ${path.relative(ROOT, outputPath)}`);
  process.exit(1);
}
console.log(`Validation report: ${path.relative(ROOT, outputPath)}`);
