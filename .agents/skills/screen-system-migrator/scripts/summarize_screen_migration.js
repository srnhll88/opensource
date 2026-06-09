#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const {
  parseCommonArgs,
  collectFiles,
  relativeToRoot,
  resolveFeatureDir,
  ensureDirForFile,
  resolveChangedFiles,
  inferOwnerFromRelativePath,
  inferSingleFeatureFromPaths,
  buildDocumentationPaths,
  buildRecommendedReadOrder,
  buildRepoSignals,
  REPORT_VERSION,
  SUITE_CONTRACT_VERSION,
} = require('../../_shared/audit_toolkit');
const {
  parseOwnershipMap,
  parseTemplateExports,
  parseScreenMigrationDoc,
  readText,
  loadJson,
} = require('../../_shared/repo_context');

const DEFAULT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const OUTPUT_DEFAULT = '.tmp/screen-system-migration.json';
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);

function printHelp() {
  console.log('Usage:');
  console.log('  node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature=planner [--feature-dir=features/planner] [--refresh] [--limit=12] [--changed-files=<csv>] [--changed-files-file=<path>] [--focus-changed-only] [--output=.tmp/screen-system-migration.json] [--root=<path>]');
  console.log('');
  console.log('Behavior:');
  console.log('  - Uses features/<feature>/SCREEN_MIGRATION.md as the primary migration source of truth when present.');
  console.log('  - Scans actual screen files to classify shared template usage, canonical Screen usage, and legacy shell holdouts.');
  console.log('  - Does not depend on the stale docs/screen-system/SCREEN_INVENTORY.csv path.');
}

function parseArgs(argv, rootDir = DEFAULT_ROOT) {
  const args = parseCommonArgs(argv, {
    rootDir,
    dirs: [],
    output: OUTPUT_DEFAULT,
    failOn: 'error',
    includeTests: false,
  });
  args.featureDir = typeof args.extras['feature-dir'] === 'string' ? args.extras['feature-dir'] : '';
  args.limit = Number(args.extras.limit || 12) || 12;
  args.refresh = args.extras.refresh === true;
  args.focusChangedOnly = args.extras['focus-changed-only'] === true;
  return args;
}

function canRefreshInventory(rootDir) {
  const pkg = loadJson(path.join(rootDir, 'package.json'), {});
  const script = String(pkg.scripts?.['screens:inventory'] || '').trim();
  if (!script) return { canRun: false, reason: 'package.json has no screens:inventory script.' };
  const directPathMatch = script.match(/node\s+([^\s]+)/);
  if (directPathMatch) {
    const target = path.join(rootDir, directPathMatch[1]);
    if (!fs.existsSync(target)) {
      return { canRun: false, reason: `package.json points to ${directPathMatch[1]}, but that file is missing in this snapshot.` };
    }
  }
  return { canRun: true, script };
}

function runInventoryRefresh(rootDir) {
  const inventory = canRefreshInventory(rootDir);
  if (!inventory.canRun) return { exitCode: 0, skipped: true, reason: inventory.reason };
  const command = process.platform === 'win32'
    ? { file: 'cmd.exe', args: ['/d', '/s', '/c', 'npm run screens:inventory'] }
    : { file: 'npm', args: ['run', 'screens:inventory'] };
  const proc = spawnSync(command.file, command.args, { cwd: rootDir, stdio: 'pipe', encoding: 'utf8', shell: false });
  return {
    exitCode: Number(proc.status === null ? 1 : proc.status),
    stdout: String(proc.stdout || '').trim().slice(-1200),
    stderr: String(proc.stderr || '').trim().slice(-1200),
    skipped: false,
    reason: inventory.script,
  };
}

function chooseFeatureDir(rootDir, args) {
  if (args.featureDir) {
    const absolute = path.resolve(rootDir, args.featureDir);
    if (fs.existsSync(absolute) && fs.statSync(absolute).isDirectory()) return absolute;
  }
  if (args.feature) return resolveFeatureDir(rootDir, args.feature);
  return '';
}

function isScreenFile(filePath) {
  return /(?:^|\/)(?:screens?|screen-demos)\//i.test(filePath) || /Screen\.[jt]sx?$/.test(filePath);
}

function parseImports(source) {
  const imports = [];
  for (const match of String(source || '').matchAll(/import[\s\S]*?from\s*['"]([^'"]+)['"]/g)) {
    imports.push({ specifier: match[1], normalized: String(match[1]).replace(/\\/g, '/').replace(/\.(?:tsx?|jsx?)$/i, ''), raw: match[0] });
  }
  return imports;
}

function extractTemplateNamesFromImport(rawImport) {
  const names = new Set();
  const namedMatch = String(rawImport || '').match(/import\s*\{([^}]+)\}\s*from/);
  if (!namedMatch) return [];
  for (const part of namedMatch[1].split(',')) {
    const cleaned = part.replace(/type\s+/g, '').trim().split(/\s+as\s+/i)[0].trim();
    if (cleaned) names.add(cleaned);
  }
  return Array.from(names);
}

function inferArchetype(relativePath, source) {
  const fileName = path.basename(relativePath);
  if (/Settings|Preference/i.test(fileName)) return 'settings';
  if (/Dashboard|Home|Today|Hub|CommandCenter|More/i.test(fileName)) return 'dashboard';
  if (/Detail|Profile|Summary|Overview/i.test(fileName)) return 'detail';
  if (/Create|Edit|Wizard|Submission|Invite|Checkin|Export/i.test(fileName) || /FormProvider|useForm|FormInput|TextInput|handleSubmit/.test(source)) return 'form';
  if (/Stats|Analytics|Report|Insights|Review|Progress|Achievement|Badge|Leaderboard|Challenge|Heatmap|Calendar/i.test(fileName)) return 'stats';
  if (/FlatList|SectionList|FlashList|ListSection|ListItem|renderItem/.test(source) || /List|Archive|History|Inbox|Templates|Tag|Area|Context|Projects|Tasks|Logbook|Upcoming/i.test(fileName)) return 'list';
  return 'screen';
}

function inferTemplate(relativePath, source) {
  const fileName = path.basename(relativePath);
  const archetype = inferArchetype(relativePath, source);
  if (archetype === 'settings') return 'SettingsScreenTemplate';
  if (archetype === 'dashboard') return 'DashboardScreenTemplate';
  if (archetype === 'detail') return 'DetailScreenTemplate';
  if (archetype === 'form') return 'FormScreenTemplate';
  if (archetype === 'stats') return 'StatsScreenTemplate';
  if (archetype === 'list') return 'ListScreen';
  if (/Calendar|Timeline|Map|Canvas|Timer|Player|ChartBuilder|Editor/i.test(fileName) || /MapView|WebView|Canvas|Skia|GestureDetector|BottomSheetModal/.test(source)) return 'Screen';
  return 'Screen';
}

function detectShell(source, imports) {
  const templateImports = imports
    .filter((entry) => /shared\/templates$/.test(entry.normalized))
    .flatMap((entry) => extractTemplateNamesFromImport(entry.raw))
    .filter((name) => /Screen|Template/.test(name));
  const directTemplateImports = imports
    .filter((entry) => /shared\/templates\/.+/.test(entry.normalized))
    .map((entry) => path.basename(entry.normalized));
  const hasScreenImport = imports.some((entry) => /design-system-v2\/components\/screen(?:\/Screen)?$/.test(entry.normalized));
  const hasSafeViewImport = imports.some((entry) => /design-system-v2\/components\/SafeView$/.test(entry.normalized));
  const hasSafeFrameImport = imports.some((entry) => /design-system-v2\/components\/screen\/SafeFrame$/.test(entry.normalized));
  const usesScreen = /<Screen\b/.test(source);
  const usesSafeView = /<SafeView\b/.test(source);
  const usesSafeFrame = /<SafeFrame\b/.test(source);

  if (templateImports.length > 0 || directTemplateImports.length > 0) {
    return { shellStatus: 'templated', actualTemplateImports: Array.from(new Set([...templateImports, ...directTemplateImports])).sort() };
  }
  if (hasSafeViewImport || usesSafeView || hasSafeFrameImport || usesSafeFrame) {
    return { shellStatus: 'legacy-shell', actualTemplateImports: [] };
  }
  if (hasScreenImport || usesScreen) {
    return { shellStatus: 'canonical-screen', actualTemplateImports: [] };
  }
  return { shellStatus: 'custom-shell', actualTemplateImports: [] };
}

function priorityForRecord(shellStatus, recommendedTemplate, docMigrated, usesLegacyShell) {
  if (usesLegacyShell) return 'high';
  if (docMigrated && shellStatus !== 'templated') return 'high';
  if (shellStatus === 'custom-shell' && recommendedTemplate !== 'Screen') return 'high';
  if (shellStatus === 'canonical-screen' && recommendedTemplate !== 'Screen') return 'medium';
  if (shellStatus === 'custom-shell' && recommendedTemplate === 'Screen') return 'medium';
  return 'low';
}

function scanFeatureScreens(rootDir, featureDir, changedFiles) {
  const relDir = relativeToRoot(rootDir, featureDir);
  const files = collectFiles(rootDir, [relDir], { includeTests: false, extensions: SOURCE_EXTENSIONS }).filter((filePath) => isScreenFile(filePath));
  const normalizedChanged = new Set((changedFiles || []).map((entry) => String(entry).replace(/^\.\//, '')));
  return files.map((filePath) => {
    const source = readText(filePath);
    const relativePath = relativeToRoot(rootDir, filePath);
    const imports = parseImports(source);
    const shell = detectShell(source, imports);
    const archetype = inferArchetype(relativePath, source);
    const recommendedTemplate = inferTemplate(relativePath, source);
    return {
      relative_path: relativePath,
      screen_name: path.basename(relativePath, path.extname(relativePath)),
      archetype,
      shell_status: shell.shellStatus,
      actual_templates: shell.actualTemplateImports,
      recommended_template: shell.shellStatus === 'templated' && shell.actualTemplateImports.length > 0 ? shell.actualTemplateImports[0] : recommendedTemplate,
      source: 'scan',
      changed: normalizedChanged.has(relativePath),
      owner: inferOwnerFromRelativePath(relativePath),
      signals: {
        uses_list_pattern: /FlatList|SectionList|FlashList|ListSection/.test(source),
        uses_form_pattern: /FormProvider|useForm|FormInput|TextInput|handleSubmit/.test(source),
        uses_legacy_shell: shell.shellStatus === 'legacy-shell',
        uses_canonical_screen: shell.shellStatus === 'canonical-screen',
      },
    };
  });
}

function mergeDocSignals(records, doc) {
  const templateFromDoc = new Map(Object.entries(doc.screenTemplates || {}));
  const docMigrated = new Set(doc.migratedScreens || []);
  const docInProgress = new Set(doc.inProgressTemplated || []);
  return records.map((record) => {
    const docTemplate = templateFromDoc.get(record.screen_name) || '';
    const migrated = docMigrated.has(record.screen_name);
    const inProgress = docInProgress.has(record.screen_name);
    const recommendedTemplate = docTemplate || record.recommended_template;
    return {
      ...record,
      doc_template: docTemplate,
      doc_migrated: migrated,
      doc_in_progress_templated: inProgress,
      recommended_template: recommendedTemplate,
      priority: priorityForRecord(record.shell_status, recommendedTemplate, migrated, record.signals.uses_legacy_shell),
      notes: [
        migrated && record.shell_status !== 'templated' ? 'document says templated but scan did not detect shared/templates usage' : '',
        inProgress && record.shell_status === 'templated' ? 'doc marks templated but still carrying planner-local debt' : '',
        !migrated && record.shell_status === 'canonical-screen' && recommendedTemplate !== 'Screen' ? 'standard shell candidate based on naming and screen structure' : '',
        record.signals.uses_legacy_shell ? 'legacy shell holdout' : '',
      ].filter(Boolean),
    };
  });
}

function buildPayload(rootDir, feature, featureDir, featureSource, args, doc, records, refresh, changedFiles = []) {
  const sorted = [...records].sort((a, b) => {
    const priorityRank = { high: 0, medium: 1, low: 2 };
    return (b.changed === true) - (a.changed === true) || (priorityRank[a.priority] || 9) - (priorityRank[b.priority] || 9) || a.relative_path.localeCompare(b.relative_path);
  });
  const focusPool = args.focusChangedOnly && sorted.some((record) => record.changed)
    ? sorted.filter((record) => record.changed)
    : sorted;
  const templated = sorted.filter((record) => record.shell_status === 'templated');
  const legacyShell = sorted.filter((record) => record.shell_status === 'legacy-shell');
  const canonical = sorted.filter((record) => record.shell_status === 'canonical-screen');
  const custom = sorted.filter((record) => record.shell_status === 'custom-shell');
  const candidates = focusPool.filter((record) => record.shell_status !== 'templated' && record.recommended_template !== 'Screen');
  const canonicalTargets = focusPool.filter((record) => record.recommended_template === 'Screen');
  const mismatches = focusPool.filter((record) => (record.doc_migrated && record.shell_status !== 'templated') || (record.doc_template && record.actual_templates.length > 0 && !record.actual_templates.includes(record.doc_template)));
  const changedRecords = sorted.filter((record) => record.changed);

  return {
    reportVersion: REPORT_VERSION,
    suiteContractVersion: SUITE_CONTRACT_VERSION,
    skillId: 'screen-system-migrator',
    generatedAt: new Date().toISOString(),
    feature,
    featureSource,
    featureDir: featureDir ? relativeToRoot(rootDir, featureDir) : '',
    sourceMode: doc.exists ? 'feature-doc+scan' : 'scan-only',
    refresh,
    changedFiles,
    focusMode: args.focusChangedOnly ? (changedRecords.length > 0 ? 'changed-only' : 'changed-only-empty') : (changedRecords.length > 0 ? 'changed-prioritized' : 'full'),
    changedSummary: {
      changedScreens: changedRecords.length,
      changedCandidates: changedRecords.filter((record) => record.shell_status !== 'templated' && record.recommended_template !== 'Screen').length,
      changedScreenTargets: changedRecords.filter((record) => record.recommended_template === 'Screen').length,
    },
    governance: {
      screenMigrationDoc: doc.exists ? relativeToRoot(rootDir, path.join(featureDir, 'SCREEN_MIGRATION.md')) : '',
      designSystemOwnershipMap: 'design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md',
      sharedTemplatesIndex: 'shared/templates/index.ts',
    },
    docBaseline: {
      exists: doc.exists,
      totalScreens: doc.baseline.totalScreens,
      templatedScreens: doc.baseline.templatedScreens,
      rawCanonicalScreens: doc.baseline.rawCanonicalScreens,
      migratedScreens: (doc.migratedScreens || []).length,
      inProgressTemplated: (doc.inProgressTemplated || []).length,
    },
    scanSummary: {
      totalScreens: sorted.length,
      templatedScreens: templated.length,
      canonicalScreenConsumers: canonical.length,
      legacyShellScreens: legacyShell.length,
      customShellScreens: custom.length,
    },
    candidateCount: candidates.length,
    screenTargetCount: canonicalTargets.length,
    legacyShellCount: legacyShell.length,
    mismatchCount: mismatches.length,
    candidates: candidates.slice(0, args.limit),
    screenTargets: canonicalTargets.slice(0, args.limit),
    mismatches: mismatches.slice(0, args.limit),
    allScreens: sorted,
  };
}

function buildOutputPaths(rootDir, outputArg) {
  const requested = String(outputArg || OUTPUT_DEFAULT).trim();
  const resolved = path.resolve(rootDir, requested);
  const extension = path.extname(resolved).toLowerCase();
  if (extension === '.json') {
    const basePath = resolved.slice(0, -extension.length);
    return {
      jsonPath: resolved,
      markdownPath: `${basePath}.md`,
      requestedAsBase: false,
    };
  }
  const basePath = extension ? resolved.slice(0, -extension.length) : resolved;
  return {
    jsonPath: `${basePath}.json`,
    markdownPath: `${basePath}.md`,
    requestedAsBase: true,
  };
}

function renderMarkdown(payload) {
  const lines = [];
  lines.push('# Screen System Migration Summary');
  lines.push('');
  lines.push(`- Report version: ${payload.reportVersion || 'n/a'}`);
  lines.push(`- Generated: ${payload.generatedAt}`);
  lines.push(`- Feature: ${payload.feature}`);
  lines.push(`- Feature source: ${payload.featureSource || 'feature-arg'}`);
  lines.push(`- Feature dir: ${payload.featureDir || 'n/a'}`);
  lines.push(`- Source mode: ${payload.sourceMode}`);
  lines.push(`- Focus mode: ${payload.focusMode}`);
  lines.push(`- Changed-files filter: ${(payload.changedFiles || []).length > 0 ? payload.changedFiles.join(', ') : 'none'}`);
  lines.push(`- Changed screens: ${payload.changedSummary.changedScreens}`);
  if (payload.docBaseline.exists) {
    lines.push(`- Doc baseline: total=${payload.docBaseline.totalScreens ?? 'n/a'} templated=${payload.docBaseline.templatedScreens ?? 'n/a'} raw-canonical=${payload.docBaseline.rawCanonicalScreens ?? 'n/a'}`);
  }
  lines.push(`- Scan summary: total=${payload.scanSummary.totalScreens} templated=${payload.scanSummary.templatedScreens} canonical=${payload.scanSummary.canonicalScreenConsumers} legacy=${payload.scanSummary.legacyShellScreens} custom=${payload.scanSummary.customShellScreens}`);
  lines.push(`- Template candidates: ${payload.candidateCount}`);
  lines.push(`- Keep on Screen: ${payload.screenTargetCount}`);
  lines.push(`- Doc/scan mismatches: ${payload.mismatchCount}`);
  lines.push('');

  lines.push('## Top Template Candidates');
  lines.push('');
  if (payload.candidates.length === 0) {
    lines.push('- None.');
  } else {
    for (const row of payload.candidates) {
      lines.push(`- [${row.priority}] ${row.relative_path}`);
      lines.push(`  - Shell: ${row.shell_status}`);
      lines.push(`  - Recommended template: ${row.recommended_template}`);
      if (row.doc_template) lines.push(`  - Doc template: ${row.doc_template}`);
      if (row.notes?.length) lines.push(`  - Notes: ${row.notes.join(' | ')}`);
    }
  }

  lines.push('');
  lines.push('## Keep On Canonical Screen');
  lines.push('');
  if (payload.screenTargets.length === 0) {
    lines.push('- None.');
  } else {
    for (const row of payload.screenTargets) {
      lines.push(`- ${row.relative_path}`);
      lines.push(`  - Shell: ${row.shell_status}`);
      if (row.notes?.length) lines.push(`  - Notes: ${row.notes.join(' | ')}`);
    }
  }

  if (payload.mismatches.length > 0) {
    lines.push('');
    lines.push('## Doc / Scan Mismatches');
    lines.push('');
    for (const row of payload.mismatches) {
      lines.push(`- ${row.relative_path}`);
      lines.push(`  - Shell: ${row.shell_status}`);
      lines.push(`  - Doc template: ${row.doc_template || 'none'}`);
      lines.push(`  - Actual templates: ${row.actual_templates.join(', ') || 'none detected'}`);
      if (row.notes?.length) lines.push(`  - Notes: ${row.notes.join(' | ')}`);
    }
  }

  return `${lines.join('\n')}\n`;
}

function runScreenSystemMigrationSummary(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const preliminaryArgs = parseArgs(argv, DEFAULT_ROOT);
  const rootDir = path.resolve(options.rootDir || preliminaryArgs.repoRoot || DEFAULT_ROOT);
  const args = rootDir === DEFAULT_ROOT && !options.rootDir ? preliminaryArgs : parseArgs(argv, rootDir);
  const changedFiles = resolveChangedFiles(rootDir, args);
  const inferredFeature = !args.feature && !args.featureDir ? inferSingleFeatureFromPaths(changedFiles) : '';
  if (!args.feature && inferredFeature) {
    args.feature = inferredFeature;
  }

  if (args.help || (!args.feature && !args.featureDir)) {
    printHelp();
    return { help: Boolean(args.help), exitCode: args.help ? 0 : 1 };
  }

  const featureDir = chooseFeatureDir(rootDir, args);
  if (!featureDir) {
    return {
      help: false,
      exitCode: 1,
      error: '[screen-system-migrator] Could not resolve the feature directory.',
    };
  }
  const feature = String(args.feature || path.basename(featureDir));
  const featureSource = args.featureDir
    ? 'feature-dir-arg'
    : inferredFeature
      ? 'changed-files'
      : 'feature-arg';

  let refresh = { exitCode: 0, skipped: true, reason: 'refresh not requested' };
  if (args.refresh) {
    refresh = runInventoryRefresh(rootDir);
    if (refresh.skipped) {
      console.log(`[screen-system-migrator] refresh skipped: ${refresh.reason}`);
    } else if (refresh.exitCode !== 0) {
      console.error(`[screen-system-migrator] inventory refresh exited with code ${refresh.exitCode}; continuing with feature-doc + direct scan mode.`);
    }
  }

  const doc = parseScreenMigrationDoc(featureDir);
  const scanned = scanFeatureScreens(rootDir, featureDir, changedFiles);
  const merged = mergeDocSignals(scanned, doc);
  const payload = buildPayload(rootDir, feature, featureDir, featureSource, args, doc, merged, refresh, changedFiles);

  const outputPaths = buildOutputPaths(rootDir, args.output || OUTPUT_DEFAULT);
  payload.artifactPaths = {
    json: relativeToRoot(rootDir, outputPaths.jsonPath),
    markdown: relativeToRoot(rootDir, outputPaths.markdownPath),
  };
  payload.documentationPaths = buildDocumentationPaths(rootDir, 'screen-system-migrator');
  payload.recommendedReadOrder = buildRecommendedReadOrder(rootDir, 'screen-system-migrator');
  payload.repoSignals = buildRepoSignals(rootDir);
  ensureDirForFile(outputPaths.jsonPath);
  fs.writeFileSync(outputPaths.jsonPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  ensureDirForFile(outputPaths.markdownPath);
  fs.writeFileSync(outputPaths.markdownPath, renderMarkdown(payload), 'utf8');

  console.log(`[screen-system-migrator] feature=${payload.feature}`);
  console.log(`[screen-system-migrator] source=${payload.sourceMode}`);
  console.log(`[screen-system-migrator] total=${payload.scanSummary.totalScreens} candidates=${payload.candidateCount} keepOnScreen=${payload.screenTargetCount}`);
  if (payload.docBaseline.exists) {
    console.log(`[screen-system-migrator] doc baseline total=${payload.docBaseline.totalScreens} templated=${payload.docBaseline.templatedScreens} raw-canonical=${payload.docBaseline.rawCanonicalScreens}`);
  }
  console.log(`[screen-system-migrator] JSON: ${relativeToRoot(rootDir, outputPaths.jsonPath)}`);
  console.log(`[screen-system-migrator] Markdown: ${relativeToRoot(rootDir, outputPaths.markdownPath)}`);

  return {
    help: false,
    exitCode: 0,
    outputPath: outputPaths.jsonPath,
    markdownReportPath: outputPaths.markdownPath,
    payload,
  };
}

function main() {
  const result = runScreenSystemMigrationSummary({
    rootDir: DEFAULT_ROOT,
    argv: process.argv.slice(2),
  });
  if (result && result.error) {
    console.error(result.error);
  }
  process.exit(result?.exitCode || 0);
}

module.exports = {
  buildOutputPaths,
  parseArgs,
  printHelp,
  runScreenSystemMigrationSummary,
};

if (require.main === module) {
  main();
}
