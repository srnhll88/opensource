#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function normalizeSlashes(value) {
  return String(value || '').replace(/\\/g, '/');
}

function pathExists(targetPath) {
  try {
    fs.accessSync(targetPath);
    return true;
  } catch (_error) {
    return false;
  }
}

function readText(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (_error) {
    return '';
  }
}

function loadJson(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (_error) {
    return fallback;
  }
}

function toRelative(rootDir, targetPath) {
  return normalizeSlashes(path.relative(rootDir, targetPath));
}

function listImmediateDirectories(dirPath) {
  if (!pathExists(dirPath)) return [];
  return fs.readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

function findRepoRoot(startDir = process.cwd()) {
  let current = path.resolve(startDir);
  while (current && current !== path.dirname(current)) {
    if (
      pathExists(path.join(current, 'package.json')) &&
      (pathExists(path.join(current, 'features')) || pathExists(path.join(current, 'design-system-v2')))
    ) {
      return current;
    }
    current = path.dirname(current);
  }
  return path.resolve(startDir);
}

function normalizeImportPath(rawPath) {
  const value = normalizeSlashes(String(rawPath || '').trim()).replace(/^\.\//, '');
  if (!value) return '';
  return value.replace(/\.(?:tsx?|jsx?)$/i, '');
}

function parseMarkdownTable(text) {
  const lines = String(text || '').split(/\r?\n/);
  const rows = [];
  let inTable = false;
  for (const line of lines) {
    if (/^\|/.test(line.trim())) {
      if (/^\|\s*---/.test(line.trim())) {
        inTable = true;
        continue;
      }
      const cols = line.split('|').slice(1, -1).map((cell) => cell.trim());
      if (cols.length > 1) rows.push(cols);
      continue;
    }
    if (inTable && rows.length > 0) break;
  }
  return rows;
}

function parseOwnershipMap(rootDir) {
  const ownershipPath = path.join(rootDir, 'design-system-v2', 'components', 'COMPONENT_OWNERSHIP_MAP.md');
  const source = readText(ownershipPath);
  const rows = parseMarkdownTable(source);
  const decisions = [];
  const canonicalPaths = new Set();
  const nonCanonicalPaths = new Set();
  const legacyToCanonical = {};

  for (const row of rows) {
    if (row.length < 4) continue;
    const [family, canonicalFile, nonCanonicalFile, decision] = row;
    if (!canonicalFile.includes('components/') && !canonicalFile.includes('forms/')) continue;
    const canonical = normalizeImportPath(canonicalFile.replace(/`/g, ''));
    const nonCanonical = normalizeImportPath(nonCanonicalFile.replace(/`/g, ''));
    decisions.push({ family, canonical, nonCanonical, decision });
    if (canonical) canonicalPaths.add(canonical);
    if (nonCanonical) {
      nonCanonicalPaths.add(nonCanonical);
      legacyToCanonical[nonCanonical] = canonical;
    }
  }

  const wrappers = new Set(
    decisions
      .filter((entry) => /wrapper|legacy/i.test(entry.decision || ''))
      .map((entry) => entry.nonCanonical)
      .filter(Boolean)
  );
  const legacyOnly = new Set(
    decisions
      .filter((entry) => /legacy/i.test(entry.decision || ''))
      .map((entry) => entry.nonCanonical)
      .filter(Boolean)
  );

  return {
    path: pathExists(ownershipPath) ? toRelative(rootDir, ownershipPath) : 'design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md',
    exists: Boolean(source),
    decisions,
    canonicalPaths: Array.from(canonicalPaths).sort(),
    nonCanonicalPaths: Array.from(nonCanonicalPaths).sort(),
    wrappers: Array.from(wrappers).sort(),
    legacyOnly: Array.from(legacyOnly).sort(),
    legacyToCanonical,
  };
}

function parseTemplateExports(rootDir) {
  const templateIndexPath = path.join(rootDir, 'shared', 'templates', 'index.ts');
  const source = readText(templateIndexPath);
  const templateNames = [];
  for (const match of source.matchAll(/export\s*\{\s*([A-Za-z0-9_]+)\s*\}\s*from\s*['"]\.\/[^'"]+['"]/g)) {
    templateNames.push(match[1]);
  }
  const filtered = Array.from(new Set(templateNames.filter((name) => /Screen|Template/.test(name)))).sort();
  return {
    path: pathExists(templateIndexPath) ? toRelative(rootDir, templateIndexPath) : 'shared/templates/index.ts',
    exists: Boolean(source),
    templateNames: filtered,
  };
}

function parseScreenMigrationDoc(featureDir) {
  const docPath = path.join(featureDir, 'SCREEN_MIGRATION.md');
  const source = readText(docPath);
  const screenTemplates = {};
  const migratedScreens = new Set();
  const inProgressTemplated = new Set();
  const baseline = {
    totalScreens: null,
    templatedScreens: null,
    rawCanonicalScreens: null,
  };

  if (!source) {
    return {
      exists: false,
      path: normalizeSlashes(path.relative(path.join(featureDir, '..', '..'), docPath)),
      baseline,
      screenTemplates,
      migratedScreens: [],
      inProgressTemplated: [],
      source,
    };
  }

  for (const match of source.matchAll(/-\s+Total\s+[^:]+:\s*`?(\d+)`?/gi)) {
    baseline.totalScreens = Number(match[1]);
  }
  for (const match of source.matchAll(/-\s+Shared-template migration:\s*`?(\d+)`?\s+screens?\s+templated/gi)) {
    baseline.templatedScreens = Number(match[1]);
  }
  for (const match of source.matchAll(/-\s+Raw canonical `?Screen`? consumers remaining:\s*`?(\d+)`?/gi)) {
    baseline.rawCanonicalScreens = Number(match[1]);
  }

  let currentTemplate = '';
  let section = '';
  const lines = source.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const templateMatch = line.match(/Target template:\s*`([^`]+)`/);
    if (templateMatch) {
      currentTemplate = templateMatch[1].trim();
      continue;
    }
    const headingMatch = line.match(/^###?\s+(.*)$/);
    if (headingMatch) {
      section = headingMatch[1].trim();
    }
    if (/^\|/.test(line.trim()) && lines[index + 1] && /^\|\s*---/.test(lines[index + 1].trim())) {
      // Header row; process subsequent body rows.
      for (let body = index + 2; body < lines.length; body += 1) {
        const bodyLine = lines[body].trim();
        if (!/^\|/.test(bodyLine)) break;
        const cols = bodyLine.split('|').slice(1, -1).map((cell) => cell.trim());
        if (cols.length < 2) continue;
        const screenName = String(cols[0] || '').replace(/`/g, '');
        const status = String(cols[1] || '');
        if (!/screen$/i.test(screenName)) continue;
        if (/Migrated/i.test(status)) {
          migratedScreens.add(screenName);
          if (currentTemplate) screenTemplates[screenName] = currentTemplate;
        }
      }
    }
    if (/^##\s+In-Progress Templated Screens/i.test(line)) {
      for (let body = index + 1; body < lines.length; body += 1) {
        const bodyLine = lines[body];
        if (/^##\s+/.test(bodyLine)) break;
        const bullet = bodyLine.match(/-\s+`?([A-Za-z0-9_]+Screen)`?/);
        if (bullet) inProgressTemplated.add(bullet[1]);
      }
    }
    if (/^##\s+Latest/i.test(line)) {
      for (let body = index + 1; body < lines.length; body += 1) {
        const bodyLine = lines[body];
        if (/^##\s+/.test(bodyLine)) break;
        const bullet = bodyLine.match(/-\s+`?([A-Za-z0-9_]+Screen)`?/);
        if (bullet) migratedScreens.add(bullet[1]);
      }
    }
  }

  return {
    exists: true,
    path: toRelative(path.join(featureDir, '..', '..'), docPath),
    baseline,
    screenTemplates,
    migratedScreens: Array.from(migratedScreens).sort(),
    inProgressTemplated: Array.from(inProgressTemplated).sort(),
    source,
    section,
  };
}

function featureNameToSchemaBase(featureName) {
  const value = String(featureName || '').trim();
  const aliases = {
    'home-property': 'homeProperty',
  };
  return aliases[value] || value;
}

function extractSchemaTableNames(schemaSource) {
  const tables = [];
  for (const match of String(schemaSource || '').matchAll(/export\s+const\s+([a-z][a-z0-9_]*)\s*=\s*new\s+Table\s*\(/g)) {
    tables.push(match[1]);
  }
  return Array.from(new Set(tables)).sort();
}

function extractSchemaTableDetails(schemaSource) {
  const source = String(schemaSource || '');
  const tableDetails = {};
  const tableRegex = /export\s+const\s+([a-z][a-z0-9_]*)\s*=\s*new\s+Table\s*\(([^]*?)\n\);/g;
  let tableMatch;
  while ((tableMatch = tableRegex.exec(source)) !== null) {
    const tableName = tableMatch[1];
    const tableBody = tableMatch[2] || '';
    const columnBlockMatch = tableBody.match(/\{([^]*?)\}\s*,\s*\{/);
    const columns = [];
    if (columnBlockMatch) {
      for (const columnMatch of columnBlockMatch[1].matchAll(/\b([a-z][a-z0-9_]*)\s*:\s*column\./g)) {
        columns.push(columnMatch[1]);
      }
    }
    tableDetails[tableName] = {
      columns: Array.from(new Set(columns)).sort(),
    };
  }
  return tableDetails;
}

function loadFeatureSchema(rootDir, featureName) {
  const schemaBase = featureNameToSchemaBase(featureName);
  const schemaPath = path.join(rootDir, 'database', 'schemas', `${schemaBase}.schema.ts`);
  const source = readText(schemaPath);
  return {
    exists: Boolean(source),
    path: source ? toRelative(rootDir, schemaPath) : `database/schemas/${schemaBase}.schema.ts`,
    featureName,
    schemaBase,
    tables: extractSchemaTableNames(source),
    tableDetails: extractSchemaTableDetails(source),
    source,
  };
}

function parseUiAuditConfig(rootDir) {
  const configPath = path.join(rootDir, '.ui-audit-config.json');
  const config = loadJson(configPath, {});
  return {
    path: pathExists(configPath) ? toRelative(rootDir, configPath) : '.ui-audit-config.json',
    exists: pathExists(configPath),
    ignoredDirs: Array.isArray(config.ignoredDirs) ? config.ignoredDirs : [],
    allowedSpacingValues: Array.isArray(config.allowedSpacingValues) ? config.allowedSpacingValues : [],
    allowedRadiusValues: Array.isArray(config.allowedRadiusValues) ? config.allowedRadiusValues : [],
    allowedZIndexValues: Array.isArray(config.allowedZIndexValues) ? config.allowedZIndexValues : [],
    allowedTypography: config.allowedTypography && typeof config.allowedTypography === 'object' ? config.allowedTypography : {},
    allowedNamedColors: Array.isArray(config.allowedNamedColors) ? config.allowedNamedColors : [],
    raw: config,
  };
}

function parseUiBaseline(rootDir) {
  const baselinePath = path.join(rootDir, '.ui-baseline.json');
  const baseline = loadJson(baselinePath, {});
  return {
    path: pathExists(baselinePath) ? toRelative(rootDir, baselinePath) : '.ui-baseline.json',
    exists: pathExists(baselinePath),
    version: Number(baseline.version || 0),
    generatedAt: baseline.generatedAt || '',
    filesScanned: Number(baseline.filesScanned || 0),
    errorCount: Number(baseline.errorCount || 0),
    warnCount: Number(baseline.warnCount || 0),
    byRule: baseline.byRule && typeof baseline.byRule === 'object' ? baseline.byRule : {},
    raw: baseline,
  };
}

function summarizeRepo(rootDir) {
  const featureNames = listImmediateDirectories(path.join(rootDir, 'features'));
  const gameNames = listImmediateDirectories(path.join(rootDir, 'games'));
  const ds = parseOwnershipMap(rootDir);
  const templates = parseTemplateExports(rootDir);
  const pkg = loadJson(path.join(rootDir, 'package.json'), {});
  return {
    rootDir,
    packageName: pkg.name || '',
    hasDesignSystemV2: pathExists(path.join(rootDir, 'design-system-v2')),
    hasSharedTemplates: pathExists(path.join(rootDir, 'shared', 'templates')),
    hasPowerSync: pathExists(path.join(rootDir, 'database', 'powersync.ts')) || pathExists(path.join(rootDir, 'database', 'PowerSyncProvider.tsx')),
    hasSupabase: pathExists(path.join(rootDir, 'supabase')) || pathExists(path.join(rootDir, 'server', 'supabase')),
    featureCount: featureNames.length,
    featureNames,
    gameCount: gameNames.length,
    gameNames,
    designSystem: {
      ownershipMap: ds,
      sharedTemplates: templates,
      uiAuditConfig: parseUiAuditConfig(rootDir),
      uiBaseline: parseUiBaseline(rootDir),
    },
  };
}

module.exports = {
  normalizeSlashes,
  pathExists,
  readText,
  loadJson,
  toRelative,
  listImmediateDirectories,
  findRepoRoot,
  normalizeImportPath,
  parseOwnershipMap,
  parseTemplateExports,
  parseScreenMigrationDoc,
  featureNameToSchemaBase,
  extractSchemaTableNames,
  extractSchemaTableDetails,
  loadFeatureSchema,
  parseUiAuditConfig,
  parseUiBaseline,
  summarizeRepo,
};
