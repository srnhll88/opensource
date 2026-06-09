#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { runAuditTriage } = require('../../audit-triage-orchestrator/scripts/run_audit_triage');
const { runFeatureMigrationSyncAudit } = require('../../feature-security-audit/scripts/run_feature_migration_sync_audit');
const { resolveChangedFiles, buildSidecarPaths, inferSingleFeatureFromPaths, buildDocumentationPaths, buildRecommendedReadOrder, buildRepoSignals, REPORT_VERSION, SUITE_CONTRACT_VERSION } = require('../../_shared/audit_toolkit');

const DEFAULT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);

function printUsage() {
  console.log(
    'Usage: node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js [--feature=<name>] [--feature-dir=<path>] [--output=<path>] [--run-audits] [--run-sync-audit] [--changed-files=<csv>] [--changed-files-file=<path>] [--audit-work-dir=<path>] [--root=<path>]'
  );
}

function normalizePath(filePath) {
  return String(filePath || '').replace(/\\/g, '/');
}

function parseArgs(argv) {
  const args = {
    feature: '',
    featureDir: '',
    output: '.tmp/feature-ship-readiness.skill.json',
    runAudits: false,
    runSyncAudit: false,
    changedFiles: [],
    changedFilesFile: '',
    auditWorkDir: '',
    root: '',
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const raw = argv[index];
    if (raw === '--run-audits') {
      args.runAudits = true;
      continue;
    }
    if (raw === '--run-sync-audit') {
      args.runSyncAudit = true;
      continue;
    }
    if (raw === '--help' || raw === '-h') {
      args.help = true;
      continue;
    }

    if (raw === '--feature' && argv[index + 1]) {
      args.feature = String(argv[index + 1]).trim();
      index += 1;
      continue;
    }
    if (raw === '--feature-dir' && argv[index + 1]) {
      args.featureDir = String(argv[index + 1]).trim();
      index += 1;
      continue;
    }
    if (raw === '--output' && argv[index + 1]) {
      args.output = String(argv[index + 1]).trim();
      index += 1;
      continue;
    }
    if (raw === '--changed-files' && argv[index + 1]) {
      args.changedFiles = String(argv[index + 1]).split(',').map((part) => part.trim()).filter(Boolean);
      index += 1;
      continue;
    }
    if (raw === '--changed-files-file' && argv[index + 1]) {
      args.changedFilesFile = String(argv[index + 1]).trim();
      index += 1;
      continue;
    }
    if (raw === '--audit-work-dir' && argv[index + 1]) {
      args.auditWorkDir = String(argv[index + 1]).trim();
      index += 1;
      continue;
    }
    if (raw === '--root' && argv[index + 1]) {
      args.root = String(argv[index + 1]).trim();
      index += 1;
      continue;
    }

    const separator = raw.indexOf('=');
    if (separator < 0) continue;
    const key = raw.slice(0, separator);
    const value = raw.slice(separator + 1).trim();

    if (key === '--feature') {
      args.feature = value;
      continue;
    }
    if (key === '--feature-dir') {
      args.featureDir = value;
      continue;
    }
    if (key === '--output') {
      args.output = value;
      continue;
    }
    if (key === '--changed-files') {
      args.changedFiles = value.split(',').map((part) => part.trim()).filter(Boolean);
      continue;
    }
    if (key === '--changed-files-file') {
      args.changedFilesFile = value;
      continue;
    }
    if (key === '--audit-work-dir') {
      args.auditWorkDir = value;
      continue;
    }
    if (key === '--root') {
      args.root = value;
      continue;
    }
  }

  return args;
}

function ensureParentDir(filePath) {
  const parent = path.dirname(filePath);
  if (!fs.existsSync(parent)) {
    fs.mkdirSync(parent, { recursive: true });
  }
}

function existsDir(filePath) {
  return fs.existsSync(filePath) && fs.statSync(filePath).isDirectory();
}

function existsFile(filePath) {
  return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
}

function readText(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (_error) {
    return '';
  }
}

function readJson(filePath, fallback = {}) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (_error) {
    return fallback;
  }
}

function escapeRegExp(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveFeatureRegistryId(featureName) {
  const aliases = {
    'home-property': 'homeProperty',
    'learning-v2': 'learning',
  };
  return aliases[String(featureName || '').trim()] || String(featureName || '').trim();
}

function extractSchemaTableNames(schemaSource) {
  const tables = new Set();
  for (const match of String(schemaSource || '').matchAll(/export\s+const\s+([a-z][a-z0-9_]*)\s*=\s*new\s+Table\s*\(/g)) {
    tables.add(String(match[1] || ''));
  }
  return Array.from(tables).sort();
}

function relativeToRoot(rootDir, filePath) {
  return normalizePath(path.relative(rootDir, filePath));
}

function listFilesRecursive(startDir, predicate) {
  if (!existsDir(startDir)) return [];

  const files = [];
  const stack = [startDir];

  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const absolutePath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(absolutePath);
        continue;
      }
      if (!entry.isFile()) continue;
      if (!predicate(absolutePath)) continue;
      files.push(absolutePath);
    }
  }

  return files.sort((left, right) => left.localeCompare(right));
}

function resolveFeature(rootDir, args) {
  const changedFeature = !args.feature && !args.featureDir ? inferSingleFeatureFromPaths(args.changedFiles || []) : '';
  const requestedFeature = args.feature || changedFeature;
  const candidates = [];
  if (args.featureDir) {
    candidates.push(path.resolve(rootDir, args.featureDir));
  }
  if (requestedFeature) {
    candidates.push(path.resolve(rootDir, requestedFeature));
    candidates.push(path.resolve(rootDir, 'features', requestedFeature));
  }

  const featureDir = candidates.find((candidate) => existsDir(candidate)) || '';
  const inferredName = featureDir
    ? path.basename(featureDir)
    : String(requestedFeature || args.featureDir || '').split(/[\\/]/).filter(Boolean).pop() || '';
  const source = args.feature
    ? 'feature-arg'
    : args.featureDir
      ? 'feature-dir-arg'
      : changedFeature
        ? 'changed-files'
        : 'unresolved';

  return {
    featureName: inferredName,
    featureDir,
    source,
  };
}

function findSchemaFile(rootDir, featureName) {
  const schemaDir = path.join(rootDir, 'database', 'schemas');
  if (!existsDir(schemaDir) || !featureName) return '';

  const targetPrefix = `${String(featureName).toLowerCase()}.schema.`;
  const entries = fs.readdirSync(schemaDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const lower = entry.name.toLowerCase();
    if (!lower.startsWith(targetPrefix)) continue;
    return path.join(schemaDir, entry.name);
  }

  return '';
}

function makeCheck(id, status, summary, details, meta) {
  return {
    id,
    status,
    summary,
    details,
    meta: meta || {},
  };
}

function runNodeScript(rootDir, scriptPath, args) {
  const relativeScriptPath = relativeToRoot(rootDir, scriptPath);
  if (
    relativeScriptPath === '.agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js' ||
    relativeScriptPath === 'scripts/run-audit-suite.js'
  ) {
    const result = runAuditTriage({ rootDir, argv: args });
    return {
      status: result?.exitCode || 0,
      stdout: '',
      stderr: String(result?.error || ''),
    };
  }
  if (
    relativeScriptPath === '.agents/skills/feature-security-audit/scripts/run_feature_migration_sync_audit.js' ||
    relativeScriptPath === 'scripts/feature-migration-sync-audit.js'
  ) {
    const result = runFeatureMigrationSyncAudit({ rootDir, argv: args });
    return {
      status: result?.exitCode || 0,
      stdout: '',
      stderr: String(result?.error || ''),
    };
  }
  return {
    status: 1,
    stdout: '',
    stderr: `Unsupported in-process script: ${relativeScriptPath}`,
  };
}

function inspectGenerator(rootDir, packageScripts, scriptName) {
  const command = String(packageScripts?.[scriptName] || '').trim();
  if (!command) {
    return makeCheck(
      scriptName,
      'info',
      `No ${scriptName} package alias found`,
      'This repo does not define that generator alias in package.json.'
    );
  }

  const match = command.match(/\bnode\s+([^\s]+)/);
  if (!match) {
    return makeCheck(
      scriptName,
      'info',
      `${scriptName} uses a non-node command`,
      `Command: ${command}`,
      { command }
    );
  }

  const target = path.resolve(rootDir, match[1]);
  if (existsFile(target)) {
    return makeCheck(
      scriptName,
      'pass',
      `${scriptName} resolves to ${relativeToRoot(rootDir, target)}`,
      `Command: ${command}`,
      { command, scriptPath: relativeToRoot(rootDir, target) }
    );
  }

  return makeCheck(
    scriptName,
    'info',
    `${scriptName} points to a missing file`,
    `Command: ${command}`,
    { command, missingPath: relativeToRoot(rootDir, target) }
  );
}

function analyzeFeatureFiles(rootDir, featureDir) {
  const usage = {
    fileCount: 0,
    hits: {
      powerSync: 0,
      directSupabase: 0,
      reactiveQuery: 0,
    },
    files: [],
  };

  const signals = {
    hasScreens: false,
    hasComponents: false,
    hasUiSurface: false,
    hasServices: false,
    hasHooks: false,
    hasDirectSupabase: false,
    hasPowerSync: false,
    hasReactiveQuery: false,
    hasDataLayer: false,
  };

  if (!featureDir) {
    return { usage, signals };
  }

  const sourceFiles = listFilesRecursive(featureDir, (filePath) => SOURCE_EXTENSIONS.has(path.extname(filePath).toLowerCase()));
  const filesWithHits = [];

  for (const filePath of sourceFiles) {
    const relative = relativeToRoot(rootDir, filePath);
    const source = readText(filePath);
    let hit = false;

    if (/\/screens\//.test(relative)) signals.hasScreens = true;
    if (/\/components\//.test(relative)) signals.hasComponents = true;
    if (/\/services\//.test(relative)) signals.hasServices = true;
    if (/\/hooks\//.test(relative)) signals.hasHooks = true;
    if (/\.(tsx|jsx)$/i.test(filePath)) signals.hasUiSurface = true;
    if (signals.hasScreens || signals.hasComponents) signals.hasUiSurface = true;

    if (/\b(getPowerSync|powerSync\.writeTransaction|powerSync\.execute|db\.writeTransaction)\b/.test(source)) {
      usage.hits.powerSync += 1;
      signals.hasPowerSync = true;
      hit = true;
    }
    if (/\bsupabase\.(from|rpc|storage|auth)\b/.test(source)) {
      usage.hits.directSupabase += 1;
      signals.hasDirectSupabase = true;
      hit = true;
    }
    if (/\buseQuery\s*\(/.test(source)) {
      usage.hits.reactiveQuery += 1;
      signals.hasReactiveQuery = true;
      hit = true;
    }

    if (hit) filesWithHits.push(relative);
  }

  usage.fileCount = filesWithHits.length;
  usage.files = filesWithHits.slice(0, 12);
  signals.hasDataLayer = usage.fileCount > 0;

  return { usage, signals };
}

function addAudit(target, id, skill, reason, level = 'required') {
  if (!target[id]) {
    target[id] = {
      id,
      skill,
      level,
      reasons: [],
    };
  }
  if (!target[id].reasons.includes(reason)) {
    target[id].reasons.push(reason);
  }
  if (level === 'required') {
    target[id].level = 'required';
  }
}

function inferAuditSelection(featureName, signals, checks, featureContext = {}) {
  const selected = {};
  const featureRegistryCheck = checks.find((check) => check.id === 'featureRegistry');
  const deepLinkCheck = checks.find((check) => check.id === 'deepLinkRoutes');
  const screenMigrationDocCheck = checks.find((check) => check.id === 'screenMigrationDoc');
  const isDataBearing = Boolean(featureContext.hasSchema || featureContext.hasSyncRules || signals.hasDataLayer);
  const needsDeepAudit = Boolean(
    isDataBearing && (
      signals.hasServices ||
      signals.hasHooks ||
      signals.hasDirectSupabase ||
      signals.hasPowerSync ||
      featureContext.hasSchema ||
      featureContext.hasSyncRules
    )
  );

  if (isDataBearing) {
    addAudit(selected, 'security', 'feature-security-audit', 'Data-bearing behavior or schema artifacts were detected for the feature.');
    addAudit(selected, 'data-integrity', 'data-integrity-audit', 'Data-bearing behavior or schema artifacts were detected for the feature.');
    addAudit(selected, 'offline-sync', 'offline-sync-audit', 'Offline-capable data paths or sync artifacts were detected for the feature.');
    addAudit(selected, 'performance', 'performance-audit', 'Service, query, or sync-bearing paths can regress latency and runtime cost.');
    addAudit(selected, 'testing-quality', 'testing-quality-audit', 'Data-bearing feature changes need test coverage review.');
  }

  if (needsDeepAudit) {
    addAudit(selected, 'deep-audit', 'feature-deep-audit', 'Data-bearing services or sync paths exist, so deeper static analysis should run before merge.');
  }

  if (signals.hasUiSurface) {
    addAudit(selected, 'ui', 'design-system-compat-auditor', 'Screens or components exist in the feature.');
    addAudit(selected, 'accessibility', 'accessibility-audit', 'UI surface exists and should be checked for accessibility regressions.');
    addAudit(selected, 'i18n', 'i18n-audit', 'UI surface exists and should be checked for localization regressions.');
    addAudit(selected, 'performance', 'performance-audit', 'UI surface exists and can regress render or list performance.');
    addAudit(selected, 'testing-quality', 'testing-quality-audit', 'UI surface changes need test coverage review.');
  }

  if (featureRegistryCheck && featureRegistryCheck.status === 'pass') {
    addAudit(selected, 'security', 'feature-security-audit', 'Feature is registered in app surfaces and should keep route security intact.');
    addAudit(selected, 'performance', 'performance-audit', 'Feature is reachable from app surfaces and should maintain navigation/runtime budgets.');
  }

  if (deepLinkCheck && deepLinkCheck.status === 'pass') {
    addAudit(selected, 'security', 'feature-security-audit', 'Deep-link or notification route handling exists for this feature.');
    addAudit(selected, 'accessibility', 'accessibility-audit', 'Route entry surfaces should preserve accessibility behavior.');
    addAudit(selected, 'i18n', 'i18n-audit', 'Route entry surfaces should preserve localized copy.');
    addAudit(selected, 'testing-quality', 'testing-quality-audit', 'Route entry surfaces should have focused regression coverage.');
  }

  if (signals.hasUiSurface && screenMigrationDocCheck && screenMigrationDocCheck.status !== 'pass') {
    addAudit(selected, 'ui', 'design-system-compat-auditor', 'UI surfaces exist but the screen migration source of truth needs refresh or creation.');
  }

  return Object.values(selected).sort((left, right) => left.id.localeCompare(right.id));
}

function buildOutputPaths(rootDir, outputArg) {
  const resolved = buildSidecarPaths(rootDir, outputArg || '.tmp/feature-ship-readiness.skill.json', '.tmp/feature-ship-readiness.skill.json');
  return {
    jsonPath: resolved.jsonPath,
    markdownPath: resolved.markdownPath,
  };
}

function appendChangedFileArgs(command, args) {
  const extras = [];
  if (Array.isArray(args.changedFiles) && args.changedFiles.length > 0) {
    extras.push(`--changed-files=${args.changedFiles.join(',')}`);
  }
  if (args.changedFilesFile) {
    extras.push(`--changed-files-file=${args.changedFilesFile}`);
  }
  return extras.length > 0 ? `${command} ${extras.join(' ')}` : command;
}

function appendReadinessArgs(command, args) {
  const extras = [];
  if (Array.isArray(args.changedFiles) && args.changedFiles.length > 0) {
    extras.push(`--changed-files=${args.changedFiles.join(',')}`);
  }
  if (args.changedFilesFile) {
    extras.push(`--changed-files-file=${args.changedFilesFile}`);
  }
  if (args.auditWorkDir) {
    extras.push(`--audit-work-dir=${args.auditWorkDir}`);
  }
  return extras.length > 0 ? `${command} ${extras.join(' ')}` : command;
}

function appendTriageArgs(command, args) {
  const extras = [];
  if (Array.isArray(args.changedFiles) && args.changedFiles.length > 0) {
    extras.push(`--changed-files=${args.changedFiles.join(',')}`);
  }
  if (args.changedFilesFile) {
    extras.push(`--changed-files-file=${args.changedFilesFile}`);
  }
  if (args.auditWorkDir) {
    extras.push(`--work-dir=${args.auditWorkDir}`);
  }
  return extras.length > 0 ? `${command} ${extras.join(' ')}` : command;
}

function classifyNestedAuditRun(auditId, exitCode) {
  const normalizedExitCode = Number(exitCode || 0);
  if (normalizedExitCode === 0) {
    return { status: 'pass', blocking: false };
  }
  if (normalizedExitCode === 2) {
    return {
      status: 'fail',
      blocking: true,
      summary: auditId === 'auditSuite' ? 'Audit suite surfaced merge blockers' : 'Feature migration/sync audit surfaced blocking issues',
    };
  }
  return {
    status: 'fail',
    blocking: true,
    summary: auditId === 'auditSuite' ? `Audit suite failed with exit code ${normalizedExitCode}` : `Feature migration/sync audit failed with exit code ${normalizedExitCode}`,
  };
}

function renderMarkdownReport(report) {
  const lines = [];
  lines.push('# Feature Ship Readiness');
  lines.push('');
  lines.push(`- Report version: ${report.reportVersion || 'n/a'}`);
  lines.push(`- Generated: ${report.meta.generatedAt}`);
  lines.push(`- Feature: ${report.meta.featureName || '(unresolved)'}`);
  lines.push(`- Feature source: ${report.meta.featureSource || 'unresolved'}`);
  lines.push(`- Feature dir: ${report.meta.featureDir || '(none)'}`);
  lines.push(`- Overall status: ${report.meta.overallStatus}`);
  lines.push('');
  lines.push('## Checks');
  lines.push('');
  for (const check of report.checks) {
    lines.push(`- [${check.status}] ${check.id}: ${check.summary}`);
    lines.push(`  - ${check.details}`);
  }

  if (report.auditSelection.required.length > 0) {
    lines.push('');
    lines.push('## Required Audits');
    lines.push('');
    for (const audit of report.auditSelection.required) {
      lines.push(`- ${audit.id} (${audit.skill})`);
      lines.push(`  - ${audit.reasons.join(' ')}`);
    }
  }

  if (report.nextActions.length > 0) {
    lines.push('');
    lines.push('## Next Actions');
    lines.push('');
    for (const action of report.nextActions) {
      lines.push(`- ${action}`);
    }
  }

  if (report.recommendedCommands.length > 0) {
    lines.push('');
    lines.push('## Recommended Commands');
    lines.push('');
    for (const command of report.recommendedCommands) {
      lines.push(`- \`${command}\``);
    }
  }

  return `${lines.join('\n')}\n`;
}

function runFeatureShipReadiness(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const args = parseArgs(argv);
  const rootDir = path.resolve(options.rootDir || args.root || DEFAULT_ROOT);

  if (args.help) {
    printUsage();
    return {
      exitCode: 0,
      help: true,
    };
  }

  args.changedFiles = resolveChangedFiles(rootDir, args);

  const outputPaths = buildOutputPaths(rootDir, args.output);
  ensureParentDir(outputPaths.jsonPath);

  const feature = resolveFeature(rootDir, args);
  const featureName = String(feature.featureName || '').trim();
  const featureDir = feature.featureDir;
  const checks = [];

  if (!featureName) {
    checks.push(
      makeCheck(
        'feature',
        'fail',
        'Feature name could not be resolved',
        'Pass --feature=<name> or --feature-dir=<path> so the readiness checker can locate the feature.'
      )
    );
  } else if (featureDir) {
    checks.push(
      makeCheck(
        'feature',
        'pass',
        `Resolved feature ${featureName}`,
        `Directory: ${relativeToRoot(rootDir, featureDir)}`,
        { featureDir: relativeToRoot(rootDir, featureDir) }
      )
    );
  } else {
    checks.push(
      makeCheck(
        'feature',
        'fail',
        `Feature ${featureName} could not be resolved to a directory`,
        'Create the feature directory or pass --feature-dir with the real path.'
      )
    );
  }

  const featureRegistryPath = path.join(rootDir, 'auth', 'constants', 'featureRegistry.ts');
  const featureRegistrySource = readText(featureRegistryPath);
  if (featureName && featureRegistrySource) {
    const featureRegistryId = resolveFeatureRegistryId(featureName);
    const featureIdPattern = new RegExp(`id:\\s*['"]${escapeRegExp(featureRegistryId)}['"]`);
    checks.push(
      featureIdPattern.test(featureRegistrySource)
        ? makeCheck(
            'featureRegistry',
            'pass',
            `Feature registry contains ${featureRegistryId}`,
            `File: ${relativeToRoot(rootDir, featureRegistryPath)}`
          )
        : makeCheck(
            'featureRegistry',
            'warn',
            `Feature registry does not contain ${featureRegistryId}`,
            `Add or confirm an entry in ${relativeToRoot(rootDir, featureRegistryPath)} if this feature is reachable from app surfaces.`
          )
    );
  }

  const deepLinkPath = path.join(rootDir, 'notifications', 'services', 'DeepLinkService.ts');
  const deepLinkSource = readText(deepLinkPath);
  if (featureName && deepLinkSource) {
    const routePattern = new RegExp(`\\b${escapeRegExp(featureName)}\\s*:\\s*\\{`, 'i');
    checks.push(
      routePattern.test(deepLinkSource)
        ? makeCheck(
            'deepLinkRoutes',
            'pass',
            `DeepLinkService contains a route block for ${featureName}`,
            `File: ${relativeToRoot(rootDir, deepLinkPath)}`
          )
        : makeCheck(
            'deepLinkRoutes',
            'info',
            `DeepLinkService has no explicit route block for ${featureName}`,
            'Only required if notifications, external links, or route restoration should open this feature.'
          )
    );
  }

  const testDir = featureName ? path.join(rootDir, '__tests__', 'features', featureName) : '';
  const testFiles = listFilesRecursive(testDir, (filePath) => /\.(test|spec)\.(ts|tsx|js|jsx)$/i.test(filePath));
  const featureTestsRoot = path.join(rootDir, '__tests__', 'features');
  const relatedTestDirs = existsDir(featureTestsRoot)
    ? fs.readdirSync(featureTestsRoot, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => name !== featureName && (name.startsWith(`${featureName}-`) || featureName.startsWith(`${name}-`)))
    : [];
  checks.push(
    existsDir(testDir)
      ? makeCheck(
          'tests',
          testFiles.length > 0 ? 'pass' : 'warn',
          testFiles.length > 0
            ? `Found ${testFiles.length} feature test file${testFiles.length === 1 ? '' : 's'}`
            : 'Feature test directory exists but contains no test files',
          `Directory: ${relativeToRoot(rootDir, testDir)}`,
          { testCount: testFiles.length }
        )
      : makeCheck(
          'tests',
          'warn',
          'No feature test directory found',
          relatedTestDirs.length > 0
            ? `Create tests under __tests__/features/${featureName || '<feature>'}. Related test dirs found: ${relatedTestDirs.join(', ')}.`
            : `Create tests under __tests__/features/${featureName || '<feature>'} when business logic, hooks, or screens change.`,
          { relatedTestDirs }
        )
  );

  const schemaFile = findSchemaFile(rootDir, featureName);
  const appSchemaPath = path.join(rootDir, 'database', 'schema.ts');
  const appSchemaSource = readText(appSchemaPath);
  const syncRulesPath = path.join(rootDir, 'database', 'sync-rules', 'sync-rules.yaml');
  const syncRulesSource = readText(syncRulesPath);
  const { usage: dataLayerUsage, signals } = analyzeFeatureFiles(rootDir, featureDir);
  const screenMigrationDocPath = featureDir ? path.join(featureDir, 'SCREEN_MIGRATION.md') : '';
  const hasScreenMigrationDoc = Boolean(screenMigrationDocPath && existsFile(screenMigrationDocPath));

  if (featureDir && signals.hasUiSurface) {
    checks.push(
      hasScreenMigrationDoc
        ? makeCheck(
            'screenMigrationDoc',
            'pass',
            'SCREEN_MIGRATION.md is present for this UI feature',
            `File: ${relativeToRoot(rootDir, screenMigrationDocPath)}`,
            { screenMigrationDoc: relativeToRoot(rootDir, screenMigrationDocPath) }
          )
        : makeCheck(
            'screenMigrationDoc',
            'warn',
            'UI surfaces exist but SCREEN_MIGRATION.md is missing',
            'Create or refresh features/<feature>/SCREEN_MIGRATION.md so screen migration status remains reviewable before merge.'
          )
    );
  }

  const schemaImportToken = schemaFile
    ? `./schemas/${path.basename(schemaFile).replace(/\.[^.]+$/, '')}`
    : '';
  const schemaSource = schemaFile ? readText(schemaFile) : '';
  const schemaTables = extractSchemaTableNames(schemaSource);

  if (schemaFile) {
    checks.push(
      makeCheck(
        'featureSchema',
        'pass',
        `Found schema file ${relativeToRoot(rootDir, schemaFile)}`,
        `database/schema.ts registration ${schemaImportToken && appSchemaSource.includes(schemaImportToken) ? 'appears present' : 'should be verified'}.`,
        {
          schemaFile: relativeToRoot(rootDir, schemaFile),
          registeredInAppSchema: Boolean(schemaImportToken && appSchemaSource.includes(schemaImportToken)),
        }
      )
    );
  } else if (dataLayerUsage.fileCount > 0) {
    checks.push(
      makeCheck(
        'featureSchema',
        'warn',
        'Feature shows data-layer usage but no matching schema file was found',
        'For user-scoped offline data, add database/schemas/<feature>.schema.ts and register it in database/schema.ts.',
        { dataLayerUsage }
      )
    );
  } else {
    checks.push(
      makeCheck(
        'featureSchema',
        'info',
        'No matching schema file found',
        'This is acceptable only if the feature does not own user-scoped synced data.'
      )
    );
  }

  if (schemaFile && syncRulesSource) {
    const hasSyncRuleCoverage = schemaTables.length > 0
      ? schemaTables.some((tableName) => new RegExp(`\\b${escapeRegExp(tableName)}\\b`, 'i').test(syncRulesSource))
      : new RegExp(`\\b${escapeRegExp(featureName)}(?:\\b|_)`, 'i').test(syncRulesSource);
    checks.push(
      hasSyncRuleCoverage
        ? makeCheck(
            'syncRules',
            'pass',
            `sync-rules mention ${featureName}`,
            `File: ${relativeToRoot(rootDir, syncRulesPath)}`
          )
        : makeCheck(
            'syncRules',
            'warn',
            `sync-rules do not appear to mention ${featureName}`,
            'Verify the feature tables are present in database/sync-rules/sync-rules.yaml.'
          )
    );
  }

  const packageJson = readJson(path.join(rootDir, 'package.json'), {});
  checks.push(inspectGenerator(rootDir, packageJson.scripts, 'generate:module'));
  checks.push(inspectGenerator(rootDir, packageJson.scripts, 'generate:checklist'));

  const auditSelection = inferAuditSelection(featureName, signals, checks, {
    hasSchema: Boolean(schemaFile),
    hasSyncRules: checks.some((check) => check.id === 'syncRules' && check.status === 'pass'),
    hasScreenMigrationDoc,
  });
  const requiredAuditIds = auditSelection.filter((item) => item.level === 'required').map((item) => item.id);

  let auditRun = null;
  const runNodeScriptImpl = options.runNodeScriptImpl || runNodeScript;
  if (args.runAudits && featureDir) {
    const suiteOutput = `.tmp/feature-ship-readiness.${featureName}.suite.json`;
    const suiteArgs = [`--dirs=${relativeToRoot(rootDir, featureDir)}`, `--output=${suiteOutput}`];
    if (requiredAuditIds.length > 0) {
      suiteArgs.push(`--only=${requiredAuditIds.join(',')}`);
    }
    if (args.changedFiles.length > 0) {
      suiteArgs.push(`--changed-files=${args.changedFiles.join(',')}`);
    }
    if (args.changedFilesFile) {
      suiteArgs.push(`--changed-files-file=${args.changedFilesFile}`);
    }
    if (args.auditWorkDir) {
      suiteArgs.push(`--work-dir=${args.auditWorkDir}`);
    }

    const result = runNodeScriptImpl(rootDir, path.join(rootDir, 'scripts', 'run-audit-suite.js'), suiteArgs);
    auditRun = {
      exitCode: Number(result.status === null ? 1 : result.status),
      output: suiteOutput,
      stderrTail: String(result.stderr || '').trim().slice(-800),
      stdoutTail: String(result.stdout || '').trim().slice(-800),
      selectedAudits: requiredAuditIds,
      changedFiles: args.changedFiles,
      workDir: args.auditWorkDir || '',
    };

    const auditSuiteOutcome = classifyNestedAuditRun('auditSuite', auditRun.exitCode);
    checks.push(
      auditSuiteOutcome.status === 'pass'
        ? makeCheck(
            'auditSuite',
            'pass',
            'Audit suite completed for the feature scope',
            `Output: ${suiteOutput}${requiredAuditIds.length > 0 ? ` (only=${requiredAuditIds.join(',')})` : ''}`,
            {
              ...auditRun,
              blocking: false,
            }
          )
        : makeCheck(
            'auditSuite',
            auditSuiteOutcome.status,
            auditSuiteOutcome.summary || `Audit suite exited with code ${auditRun.exitCode}`,
            `Inspect ${suiteOutput} and command output for blockers.`,
            {
              ...auditRun,
              blocking: auditSuiteOutcome.blocking,
            }
          )
    );
  } else {
    checks.push(
      makeCheck(
        'auditSuite',
        'info',
        'Audit suite was not executed',
        requiredAuditIds.length > 0
          ? `Pass --run-audits to run the required audit subset: ${requiredAuditIds.join(', ')}.`
          : 'Pass --run-audits to collect feature-scoped audit evidence.'
      )
    );
  }

  let syncAuditRun = null;
  const shouldExpectSyncAudit = signals.hasDataLayer || Boolean(schemaFile);
  if (args.runSyncAudit && featureName) {
    const syncOutput = `.tmp/feature-ship-readiness.${featureName}.sync.json`;
    const syncArgs = [`--feature=${featureName}`, `--output=${syncOutput}`];
    if (featureDir) {
      syncArgs.push(`--feature-dir=${relativeToRoot(rootDir, featureDir)}`);
    }

    const result = runNodeScriptImpl(rootDir, path.join(rootDir, 'scripts', 'feature-migration-sync-audit.js'), syncArgs);
    syncAuditRun = {
      exitCode: Number(result.status === null ? 1 : result.status),
      output: syncOutput,
      stderrTail: String(result.stderr || '').trim().slice(-800),
      stdoutTail: String(result.stdout || '').trim().slice(-800),
    };

    const syncAuditOutcome = classifyNestedAuditRun('featureMigrationSyncAudit', syncAuditRun.exitCode);
    checks.push(
      syncAuditOutcome.status === 'pass'
        ? makeCheck(
            'featureMigrationSyncAudit',
            'pass',
            'Feature migration/sync audit completed',
            `Output: ${syncOutput}`,
            {
              ...syncAuditRun,
              blocking: false,
            }
          )
        : makeCheck(
            'featureMigrationSyncAudit',
            syncAuditOutcome.status,
            syncAuditOutcome.summary || `Feature migration/sync audit exited with code ${syncAuditRun.exitCode}`,
            `Inspect ${syncOutput} and command output for missing schema or sync-rule coverage.`,
            {
              ...syncAuditRun,
              blocking: syncAuditOutcome.blocking,
            }
          )
    );
  } else {
    checks.push(
      makeCheck(
        'featureMigrationSyncAudit',
        shouldExpectSyncAudit ? 'warn' : 'info',
        shouldExpectSyncAudit
          ? 'Feature migration/sync audit was not executed for a data-bearing feature'
          : 'Feature migration/sync audit was not executed',
        shouldExpectSyncAudit
          ? 'Pass --run-sync-audit before merge so schema and sync parity are verified.'
          : 'Pass --run-sync-audit for data-bearing features.'
      )
    );
  }

  const failingChecks = checks.filter((check) => check.status === 'fail');
  const warningChecks = checks.filter((check) => check.status === 'warn');
  const overallStatus = failingChecks.length > 0 ? 'fail' : warningChecks.length > 0 ? 'warn' : 'pass';

  const nextActions = [];
  for (const check of warningChecks.concat(failingChecks)) {
    if (check.id === 'featureRegistry') {
      nextActions.push('Add or verify the feature entry in auth/constants/featureRegistry.ts.');
    } else if (check.id === 'tests') {
      nextActions.push(`Add focused tests under __tests__/features/${featureName || '<feature>'}.`);
    } else if (check.id === 'featureSchema' || check.id === 'syncRules') {
      nextActions.push('Align the feature schema, app schema registry, migrations, and sync rules before merge.');
    } else if (check.id === 'screenMigrationDoc') {
      nextActions.push('Create or refresh features/<feature>/SCREEN_MIGRATION.md and re-run the screen migration summary.');
    } else if (check.id === 'auditSuite') {
      nextActions.push(
        requiredAuditIds.length > 0
          ? `Run the required audit subset: ${requiredAuditIds.join(', ')}.`
          : 'Open the feature-scoped audit summary and fix blockers in owner order.'
      );
    } else if (check.id === 'featureMigrationSyncAudit') {
      nextActions.push('Review feature migration/sync audit output and close schema or sync parity gaps.');
    } else if (check.id === 'feature') {
      nextActions.push('Pass a resolvable --feature or --feature-dir before using this readiness check.');
    }
  }

  if (!args.runAudits && requiredAuditIds.length > 0) {
    nextActions.push(`Run the required audit subset before merge: ${requiredAuditIds.join(', ')}.`);
  }

  const report = {
    reportVersion: REPORT_VERSION,
    suiteContractVersion: SUITE_CONTRACT_VERSION,
    skillId: 'feature-ship-readiness',
    meta: {
      generatedAt: new Date().toISOString(),
      contractVersion: SUITE_CONTRACT_VERSION,
      root: normalizePath(rootDir),
      featureName,
      featureSource: feature.source,
      featureDir: featureDir ? relativeToRoot(rootDir, featureDir) : '',
      overallStatus,
      changedFiles: args.changedFiles,
      auditWorkDir: args.auditWorkDir || '',
      screenMigrationDoc: hasScreenMigrationDoc ? relativeToRoot(rootDir, screenMigrationDocPath) : '',
    },
    dataLayerUsage,
    auditSelection: {
      required: auditSelection.filter((item) => item.level === 'required'),
      signals,
    },
    recommendedCommands: [
      featureName ? appendReadinessArgs(`node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature=${featureName} --run-audits`, args) : '',
      shouldExpectSyncAudit && featureName ? `node .agents/skills/feature-security-audit/scripts/run_feature_migration_sync_audit.js --feature=${featureName}${featureDir ? ` --feature-dir=${relativeToRoot(rootDir, featureDir)}` : ''}` : '',
      featureName && requiredAuditIds.includes('deep-audit') ? appendChangedFileArgs(`node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature=${featureName} --fail-on=none`, args) : '',
      featureName && signals.hasUiSurface ? appendChangedFileArgs(`node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature=${featureName}${featureDir ? ` --feature-dir=${relativeToRoot(rootDir, featureDir)}` : ''}${args.changedFiles.length > 0 || args.changedFilesFile ? ' --focus-changed-only' : ''}`, args) : '',
      featureDir && requiredAuditIds.length > 0 ? appendTriageArgs(`node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js --dirs=${relativeToRoot(rootDir, featureDir)} --only=${requiredAuditIds.join(',')}`, {
        changedFiles: args.changedFiles,
        changedFilesFile: args.changedFilesFile,
        auditWorkDir: args.auditWorkDir,
      }) : '',
    ].filter(Boolean),
    nextActions: [...new Set(nextActions)],
    checks,
  };

  report.artifactPaths = {
    json: relativeToRoot(rootDir, outputPaths.jsonPath),
    markdown: relativeToRoot(rootDir, outputPaths.markdownPath),
  };
  report.documentationPaths = buildDocumentationPaths(rootDir, 'feature-ship-readiness');
  report.recommendedReadOrder = buildRecommendedReadOrder(rootDir, 'feature-ship-readiness');
  report.repoSignals = buildRepoSignals(rootDir);
  fs.writeFileSync(outputPaths.jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  fs.writeFileSync(outputPaths.markdownPath, renderMarkdownReport(report), 'utf8');
  console.log(`[feature-ship-readiness] wrote ${relativeToRoot(rootDir, outputPaths.jsonPath)}`);
  console.log(`[feature-ship-readiness] markdown ${relativeToRoot(rootDir, outputPaths.markdownPath)}`);

  return {
    report,
    outputPath: outputPaths.jsonPath,
    markdownReportPath: outputPaths.markdownPath,
    exitCode: overallStatus === 'fail' ? 2 : 0,
  };
}

function main() {
  const run = runFeatureShipReadiness({
    rootDir: DEFAULT_ROOT,
    argv: process.argv.slice(2),
  });

  if (run && Number.isInteger(run.exitCode)) {
    process.exit(run.exitCode);
  }
}

module.exports = {
  classifyNestedAuditRun,
  inferAuditSelection,
  parseArgs,
  printUsage,
  resolveFeature,
  runFeatureShipReadiness,
};

if (require.main === module) {
  main();
}
