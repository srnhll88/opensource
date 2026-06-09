#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { auditFeature } = require('./lib/feature_migration_sync_audit');
const { ensureDirForFile, relativeToRoot, resolveFeatureDir, buildSidecarPaths, buildDocumentationPaths, buildRecommendedReadOrder, buildRepoSignals, REPORT_VERSION, SUITE_CONTRACT_VERSION } = require('../../_shared/audit_toolkit');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');

function parseArgs(argv) {
  const args = {
    feature: '',
    featureDir: '',
    output: '.tmp/feature-migration-sync-audit.json',
    root: '',
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i];
    if (raw === '--help' || raw === '-h') args.help = true;
    else if (raw === '--feature' && argv[i + 1]) args.feature = argv[++i];
    else if (raw.startsWith('--feature=')) args.feature = raw.slice('--feature='.length);
    else if (raw === '--feature-dir' && argv[i + 1]) args.featureDir = argv[++i];
    else if (raw.startsWith('--feature-dir=')) args.featureDir = raw.slice('--feature-dir='.length);
    else if (raw === '--output' && argv[i + 1]) args.output = argv[++i];
    else if (raw.startsWith('--output=')) args.output = raw.slice('--output='.length);
    else if (raw === '--root' && argv[i + 1]) args.root = argv[++i];
    else if (raw.startsWith('--root=')) args.root = raw.slice('--root='.length);
  }
  return args;
}

function buildOutputPaths(rootDir, outputArg) {
  const resolved = buildSidecarPaths(rootDir, outputArg || '.tmp/feature-migration-sync-audit.json', '.tmp/feature-migration-sync-audit.json');
  return {
    jsonPath: resolved.jsonPath,
    markdownPath: resolved.markdownPath,
    requestedAsBase: resolved.requestedAsBase,
  };
}

function renderMarkdown(payload) {
  const lines = [];
  lines.push('# Feature Migration and Sync Parity Audit');
  lines.push('');
  lines.push(`- Report version: ${payload.reportVersion || 'n/a'}`);
  lines.push(`- Feature: ${payload.feature}`);
  lines.push(`- Feature source: ${payload.featureSource || 'feature-arg'}`);
  lines.push(`- Feature dir: ${payload.featureDir}`);
  lines.push(`- Schema file: ${payload.schema.path || 'none'}`);
  lines.push(`- Schema registered: ${payload.schema.registeredInMainSchema ? 'yes' : 'no'}`);
  lines.push(`- Tables: ${payload.tables.join(', ') || 'none inferred'}`);
  lines.push(`- Issues: ${payload.issues.length}`);
  lines.push(`- Blocking: ${payload.summary?.blockingCount || 0}`);
  lines.push(`- Warnings: ${payload.summary?.warnCount || 0}`);
  lines.push('');

  if (payload.issues.length > 0) {
    lines.push('## Issues');
    lines.push('');
    for (const issue of payload.issues) {
      lines.push(`- [${issue.severity || 'info'}] [${issue.code}] ${issue.message}`);
      if (issue.recommendation) lines.push(`  - Recommendation: ${issue.recommendation}`);
      if ((issue.data || []).length > 0) lines.push(`  - Data: ${(issue.data || []).join(', ')}`);
      if (issue.confidence) lines.push(`  - Confidence: ${issue.confidence}`);
    }
  }

  if ((payload.migrationCoverage?.missingTables || []).length > 0) {
    lines.push('');
    lines.push('## Missing Migration Coverage');
    lines.push('');
    for (const table of payload.migrationCoverage.missingTables) {
      lines.push(`- ${table}`);
    }
  }

  if ((payload.syncCoverage?.missingTables || []).length > 0) {
    lines.push('');
    lines.push('## Missing Sync Rules');
    lines.push('');
    for (const table of payload.syncCoverage.missingTables) {
      lines.push(`- ${table}`);
    }
  }

  return `${lines.join('\n')}\n`;
}

function runFeatureMigrationSyncAudit(options = {}) {
  const args = parseArgs(Array.isArray(options.argv) ? options.argv : process.argv.slice(2));
  const rootDir = path.resolve(options.rootDir || args.root || ROOT);
  if (args.help || (!args.feature && !args.featureDir)) {
    if (args.help) {
      console.log('Usage: node .agents/skills/feature-security-audit/scripts/run_feature_migration_sync_audit.js --feature=<name> [--feature-dir=<path>] [--output=.tmp/feature-migration-sync-audit.json] [--root=<path>]');
    }
    return {
      help: args.help,
      exitCode: args.help ? 0 : 1,
      error: args.help ? '' : 'Missing required --feature argument or resolvable --feature-dir.',
    };
  }
  const requestedFeatureDir = args.featureDir ? relativeToRoot(rootDir, path.resolve(rootDir, args.featureDir)) : '';
  const inferredFeature = args.feature || (args.featureDir ? path.basename(path.resolve(rootDir, args.featureDir)) : '');
  const resolvedFeatureDir = requestedFeatureDir || relativeToRoot(rootDir, resolveFeatureDir(rootDir, inferredFeature) || '');
  const result = auditFeature(rootDir, {
    feature: inferredFeature,
    featureDir: resolvedFeatureDir,
    migrations: ['database/migrations', 'database/migrations/supabase', 'database/migrations/supabase/migrated'],
    syncRules: 'database/sync-rules/sync-rules.yaml',
  });
  const issueSummary = result.issues.reduce((acc, issue) => {
    const severity = String(issue && issue.severity || 'info').toLowerCase();
    acc.bySeverity[severity] = (acc.bySeverity[severity] || 0) + 1;
    if (severity === 'error' || severity === 'critical' || severity === 'high') acc.blockingCount += 1;
    if (severity === 'warn' || severity === 'warning' || severity === 'medium') acc.warnCount += 1;
    if (!['error', 'critical', 'high', 'warn', 'warning', 'medium'].includes(severity)) acc.infoCount += 1;
    return acc;
  }, { bySeverity: {}, blockingCount: 0, warnCount: 0, infoCount: 0 });
  const payload = {
    reportVersion: REPORT_VERSION,
    suiteContractVersion: SUITE_CONTRACT_VERSION,
    skillId: 'feature-migration-sync-audit',
    generatedAt: new Date().toISOString(),
    feature: inferredFeature,
    featureSource: args.feature ? 'feature-arg' : args.featureDir ? 'feature-dir-arg' : 'unresolved',
    featureDir: resolvedFeatureDir,
    summary: {
      issueCount: result.issues.length,
      blockingCount: issueSummary.blockingCount,
      warnCount: issueSummary.warnCount,
      infoCount: issueSummary.infoCount,
      missingMigrationCount: (result.migrationCoverage && result.migrationCoverage.missingTables || []).length,
      missingSyncRuleCount: (result.syncCoverage && result.syncCoverage.missingTables || []).length,
      schemaRegistered: Boolean(result.schema && result.schema.registeredInMainSchema),
      bySeverity: issueSummary.bySeverity,
    },
    issues: result.issues,
    tables: result.tables,
    schema: result.schema,
    migrationCoverage: result.migrationCoverage,
    syncCoverage: result.syncCoverage,
  };
  const outputPaths = buildOutputPaths(rootDir, args.output);
  payload.artifactPaths = {
    json: relativeToRoot(rootDir, outputPaths.jsonPath),
    markdown: relativeToRoot(rootDir, outputPaths.markdownPath),
  };
  payload.documentationPaths = buildDocumentationPaths(rootDir, 'feature-security-audit');
  payload.recommendedReadOrder = buildRecommendedReadOrder(rootDir, 'feature-security-audit');
  payload.repoSignals = buildRepoSignals(rootDir);
  ensureDirForFile(outputPaths.jsonPath);
  fs.writeFileSync(outputPaths.jsonPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  ensureDirForFile(outputPaths.markdownPath);
  fs.writeFileSync(outputPaths.markdownPath, renderMarkdown(payload), 'utf8');
  console.log(`[feature-migration-sync-audit] Feature: ${payload.feature}`);
  console.log(`[feature-migration-sync-audit] Tables: ${payload.tables.join(', ') || 'none inferred'}`);
  console.log(`[feature-migration-sync-audit] Issues: ${payload.issues.length}`);
  console.log(`[feature-migration-sync-audit] JSON: ${relativeToRoot(rootDir, outputPaths.jsonPath)}`);
  console.log(`[feature-migration-sync-audit] Markdown: ${relativeToRoot(rootDir, outputPaths.markdownPath)}`);
  return {
    help: false,
    exitCode: payload.summary.blockingCount > 0 ? 2 : 0,
    outputPath: outputPaths.jsonPath,
    markdownPath: outputPaths.markdownPath,
    payload,
  };
}

function main() {
  const result = runFeatureMigrationSyncAudit();
  if (result && result.error) {
    console.error(result.error);
  }
  process.exit(result.exitCode || 0);
}

module.exports = {
  buildOutputPaths,
  parseArgs,
  renderMarkdown,
  runFeatureMigrationSyncAudit,
};

if (require.main === module) {
  main();
}
