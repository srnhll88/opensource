#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { collectFiles, readText, relativeToRoot, resolveFeatureDir } = require('../../../_shared/audit_toolkit');
const { loadFeatureSchema, featureNameToSchemaBase } = require('../../../_shared/repo_context');

function unique(items) {
  return Array.from(new Set((items || []).filter(Boolean)));
}

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function prefixCandidates(feature) {
  const raw = String(feature || '').trim();
  const aliases = {
    'home-property': 'home_property',
  };
  const normalized = aliases[raw] || raw.replace(/-/g, '_');
  const stripped = normalized.replace(/_v\d+$/i, '');
  return unique([normalized, stripped].filter(Boolean));
}

function inferFeatureTablesFromCode(root, feature) {
  const featureDir = resolveFeatureDir(root, feature);
  if (!featureDir) return [];
  const relDir = relativeToRoot(root, featureDir);
  const files = collectFiles(root, [relDir], { includeTests: true, extensions: new Set(['.ts', '.tsx', '.js', '.jsx', '.sql']) });
  const prefixes = prefixCandidates(feature);
  const tables = new Set();

  for (const file of files) {
    const source = readText(file);
    if (!source) continue;
    for (const match of source.matchAll(/(?:\.from\(|\bfrom\s*\(|\binto\s+|\bupdate\s+|\bdelete\s+from\s+|\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?)['"`]?([a-z][a-z0-9_]*)['"`]?/gi)) {
      const table = String(match[1] || '');
      if (prefixes.some((prefix) => table.startsWith(prefix))) tables.add(table);
    }
  }

  return Array.from(tables).sort();
}

function extractFeatureTables(root, feature) {
  const schema = loadFeatureSchema(root, feature);
  if (schema.exists && schema.tables.length > 0) {
    return schema.tables.filter((table) => !['users', 'profiles'].includes(table));
  }
  return inferFeatureTablesFromCode(root, feature).filter((table) => !['users', 'profiles'].includes(table));
}

function loadMigrationSource(root, migrationDirs) {
  const dirs = Array.isArray(migrationDirs) ? migrationDirs : [];
  return dirs
    .map((dir) => path.join(root, dir))
    .filter((dir) => fs.existsSync(dir))
    .flatMap((dir) => collectFiles(root, [relativeToRoot(root, dir)], { includeTests: true, extensions: new Set(['.sql', '.ts', '.js']) }))
    .map((file) => readText(file))
    .join('\n');
}

function extractSyncTables(syncRulesSource) {
  const tables = new Set();
  for (const match of String(syncRulesSource || '').matchAll(/\bfrom\s+([a-z][a-z0-9_]+)/gi)) {
    tables.add(String(match[1] || ''));
  }
  return Array.from(tables).sort();
}

function isFeatureSchemaRegistered(root, schemaBase) {
  const schemaRegistrySource = readText(path.join(root, 'database', 'schema.ts'));
  if (!schemaRegistrySource) return false;
  return new RegExp(`['"]\\.\/schemas\/${escapeRegex(schemaBase)}\\.schema['"]`).test(schemaRegistrySource);
}

function auditFeature(root, options = {}) {
  const feature = String(options.feature || '').trim();
  const schema = loadFeatureSchema(root, feature);
  const tables = extractFeatureTables(root, feature);
  const issues = [];
  const migrationSources = loadMigrationSource(root, options.migrations);
  const syncRulesPath = path.join(root, options.syncRules || 'database/sync-rules/sync-rules.yaml');
  const syncRulesSource = fs.existsSync(syncRulesPath) ? readText(syncRulesPath) : '';
  const syncTables = extractSyncTables(syncRulesSource);
  const schemaBase = featureNameToSchemaBase(feature);
  const registeredInMainSchema = schema.exists ? isFeatureSchemaRegistered(root, schemaBase) : false;

  if (!schema.exists && tables.length > 0) {
    issues.push({
      code: 'MIG-FEATURE-003',
      severity: 'warn',
      confidence: 'medium',
      message: `No dedicated database/schemas/${schemaBase}.schema.ts file was found for feature ${feature}; table coverage was inferred from code references.`,
      recommendation: 'Add a dedicated PowerSync schema file for the feature before shipping local-first tables.',
      data: tables,
    });
  }

  if (schema.exists && !registeredInMainSchema) {
    issues.push({
      code: 'MIG-FEATURE-004',
      severity: 'error',
      confidence: 'high',
      message: `database/schema.ts does not appear to register ${schema.path}.`,
      recommendation: `Import ${schema.path} into database/schema.ts and register the feature tables in the main PowerSync schema.`,
      data: [schema.path],
    });
  }

  const missingMigrations = tables.filter((table) => !new RegExp(`\\b${escapeRegex(table)}\\b`, 'i').test(migrationSources));
  if (missingMigrations.length > 0) {
    issues.push({
      code: schema.exists ? 'MIG-FEATURE-001' : 'MIG-FEATURE-002',
      severity: schema.exists ? 'error' : 'warn',
      confidence: schema.exists ? 'high' : 'medium',
      message: `Migration coverage appears incomplete for feature ${feature}.`,
      recommendation: 'Add or verify migrations for every schema-backed feature table before merge.',
      data: missingMigrations,
    });
  }

  if (!syncRulesSource) {
    issues.push({
      code: 'SYNC-FEATURE-002',
      severity: 'warn',
      confidence: 'medium',
      message: 'database/sync-rules/sync-rules.yaml could not be read.',
      recommendation: 'Restore the sync rules file and verify the feature bucket coverage.',
      data: [],
    });
  }

  const missingSyncRules = tables.filter((table) => !syncTables.includes(table));
  if (missingSyncRules.length > 0) {
    issues.push({
      code: tables.length > 0 ? 'SYNC-FEATURE-001' : 'SYNC-FEATURE-004',
      severity: tables.length > 0 ? 'error' : 'warn',
      confidence: schema.exists ? 'high' : 'medium',
      message: `PowerSync rules appear incomplete for feature ${feature}.`,
      recommendation: 'Add feature tables to the correct PowerSync bucket with explicit ownership filters.',
      data: missingSyncRules,
    });
  }

  const prefixes = prefixCandidates(feature);
  const staleSyncRules = syncTables.filter((table) => {
    if (!prefixes.some((prefix) => table.startsWith(prefix))) {
      return false;
    }
    if (feature === 'learning-v2' && !/_v2$/i.test(table)) {
      return false;
    }
    return !tables.includes(table);
  });
  if (staleSyncRules.length > 0) {
    issues.push({
      code: 'SYNC-FEATURE-003',
      severity: 'warn',
      confidence: 'medium',
      message: `PowerSync rules reference feature-prefixed tables that are not present in the current feature schema/code signals for ${feature}.`,
      recommendation: 'Review whether these sync rules are stale, belong to another feature phase, or should be added back into the feature schema.',
      data: staleSyncRules,
    });
  }

  return {
    issues,
    tables,
    schema: {
      exists: schema.exists,
      path: schema.path,
      schemaBase,
      registeredInMainSchema,
      tableDetails: schema.tableDetails,
    },
    migrationCoverage: {
      missingTables: missingMigrations,
    },
    syncCoverage: {
      missingTables: missingSyncRules,
      staleFeaturePrefixedTables: staleSyncRules,
      syncRulesPath: options.syncRules || 'database/sync-rules/sync-rules.yaml',
    },
  };
}

module.exports = {
  auditFeature,
  extractFeatureTables,
  inferFeatureTablesFromCode,
  extractSyncTables,
};
