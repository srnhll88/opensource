#!/usr/bin/env node
// CLI options supported: --root, --changed-files, --changed-files-file, --output, --suppressions, --strict-suppressions
const path = require('path');
const fs = require('fs');
const {
  parseCommonArgsWithRoot,
  readText,
  lineOfIndex,
  relativeToRoot,
  writeAuditArtifacts,
  printSummary,
} = require('../../_shared/audit_toolkit');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const DEFAULT_DIRS = ['database', 'supabase'];

const RULES = [
  {
    ruleId: 'MIG-SAFE-001',
    severity: 'error',
    category: 'migration',
    message: 'Table declared in client schema is missing from sync-rules.yaml configuration.',
    remediation: 'Add corresponding sync rules inside database/sync-rules/sync-rules.yaml to ensure client gets data.',
    confidence: 'high',
  },
  {
    ruleId: 'MIG-SAFE-002',
    severity: 'error',
    category: 'migration',
    message: 'Destructive or breaking SQL statement detected in database migration files.',
    remediation: 'Avoid DROP TABLE, DROP COLUMN, TRUNCATE, or RENAME in migration scripts for live systems. Use additive, backward-compatible migrations instead.',
    confidence: 'high',
  },
  {
    ruleId: 'MIG-SAFE-003',
    severity: 'warn',
    category: 'migration',
    message: 'Potential client-server schema drift between PowerSync schema and sync rules.',
    remediation: 'Ensure every table synced in sync-rules.yaml is registered in database/schema.ts (and vice versa) so the client SQLite schema stays consistent.',
    confidence: 'medium',
  },
];

// Brace-match the object/array literal that starts at the first opener at/after `fromIndex`.
function extractBalanced(source, fromIndex) {
  const openers = { '{': '}', '[': ']', '(': ')' };
  let start = -1;
  let open = '';
  for (let i = fromIndex; i < source.length; i += 1) {
    if (openers[source[i]]) { start = i; open = source[i]; break; }
  }
  if (start < 0) return '';
  const close = openers[open];
  let depth = 0;
  let quote = '';
  let escaped = false;
  for (let i = start; i < source.length; i += 1) {
    const ch = source[i];
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '\'' || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === open) depth += 1;
    else if (ch === close) { depth -= 1; if (depth === 0) return source.slice(start, i + 1); }
  }
  return source.slice(start);
}

function stripComments(text) {
  return String(text || '')
    .replace(/\/\*[\s\S]*?\*\//g, '') // block comments
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1'); // line comments (keep http://)
}

// Split a top-level object/array body on commas, respecting nested braces/strings.
function splitTopLevel(body) {
  const parts = [];
  let depth = 0;
  let quote = '';
  let escaped = false;
  let current = '';
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (quote) {
      current += ch;
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '\'' || ch === '"' || ch === '`') { quote = ch; current += ch; continue; }
    if (ch === '{' || ch === '[' || ch === '(') { depth += 1; current += ch; continue; }
    if (ch === '}' || ch === ']' || ch === ')') { depth -= 1; current += ch; continue; }
    if (ch === ',' && depth === 0) { parts.push(current); current = ''; continue; }
    current += ch;
  }
  if (current.trim()) parts.push(current);
  return parts;
}

// Robustly extract registered client table names from database/schema.ts.
function extractSchemaTables(schemaSource) {
  const tables = new Set();
  if (!schemaSource) return tables;
  const schemaIdx = schemaSource.search(/new\s+Schema\s*\(/);
  if (schemaIdx >= 0) {
    const afterParen = schemaSource.indexOf('(', schemaIdx);
    const literal = extractBalanced(schemaSource, afterParen);
    // literal includes the outer { } or [ ]
    const inner = literal.replace(/^[\s({\[]+/, '').replace(/[\s)}\]]+$/, '');
    const body = stripComments(inner);
    for (const segRaw of splitTopLevel(body)) {
      const seg = segRaw.trim();
      if (!seg || seg.startsWith('...')) continue;
      // shorthand `tasks`, keyed `tasks: tasksTable`, or quoted `'tasks': ...`
      const keyMatch = seg.match(/^['"`]?([A-Za-z_$][\w$]*)['"`]?\s*(?::|$)/);
      if (keyMatch) tables.add(keyMatch[1]);
    }
  }
  return tables;
}

// Extract table names referenced by FROM clauses in sync rules (comments stripped).
function extractSyncedTables(syncRulesSource) {
  const tables = new Set();
  if (!syncRulesSource) return tables;
  const lines = syncRulesSource.split(/\r?\n/).filter((l) => !/^\s*#/.test(l));
  const cleaned = lines.join('\n');
  const re = /FROM\s+([A-Za-z_][\w]*)/gi;
  let m;
  while ((m = re.exec(cleaned)) !== null) tables.add(m[1]);
  return tables;
}

function runMigrationSafetyAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/migration-safety-audit.json',
    failOn: 'none',
  });

  const findings = [];

  const schemaPath = path.join(rootDir, 'database', 'schema.ts');
  const syncRulesPath = path.join(rootDir, 'database', 'sync-rules', 'sync-rules.yaml');
  const migrationsDir = path.join(rootDir, 'supabase', 'migrations');

  const schemaSource = readText(schemaPath);
  const syncRulesSource = readText(syncRulesPath);

  const clientTables = extractSchemaTables(schemaSource);
  const syncedTables = extractSyncedTables(syncRulesSource);

  // MIG-SAFE-001: each client-registered table must be synced.
  if (syncRulesSource) {
    for (const table of clientTables) {
      if (!syncedTables.has(table)) {
        findings.push({
          ruleId: 'MIG-SAFE-001',
          severity: 'error',
          category: 'migration',
          file: 'database/sync-rules/sync-rules.yaml',
          line: 1,
          message: `Table "${table}" declared in client schema is missing from sync-rules.yaml configuration.`,
          evidence: `client table: ${table}`,
          remediation: `Add a SELECT rule for "${table}" inside the sync rules file under the appropriate bucket so the client receives its data.`,
        });
      }
    }
  }

  // MIG-SAFE-003: reverse drift — a synced table that is not registered in the client schema.
  if (schemaSource) {
    for (const table of syncedTables) {
      if (!clientTables.has(table)) {
        findings.push({
          ruleId: 'MIG-SAFE-003',
          severity: 'warn',
          category: 'migration',
          file: 'database/schema.ts',
          line: 1,
          message: `Table "${table}" is synced in sync-rules.yaml but is not registered in the client PowerSync schema.`,
          evidence: `synced table: ${table}`,
          remediation: `Register "${table}" in database/schema.ts (new Schema({ ... })) or remove its sync rule to avoid client-server drift.`,
        });
      }
    }
  }

  // MIG-SAFE-002: destructive / breaking SQL in migrations.
  let filesScannedCount = 0;
  if (fs.existsSync(migrationsDir)) {
    const migrationFiles = fs.readdirSync(migrationsDir).filter((file) => file.endsWith('.sql'));
    const destructiveRegexes = [
      { pattern: /\bDROP\s+TABLE\b/gi, name: 'DROP TABLE' },
      { pattern: /\bDROP\s+COLUMN\b/gi, name: 'DROP COLUMN' },
      { pattern: /\bTRUNCATE\b/gi, name: 'TRUNCATE' },
      { pattern: /\bALTER\s+TABLE[\s\S]{0,80}?\bRENAME\b/gi, name: 'RENAME (table/column)' },
    ];
    migrationFiles.forEach((file) => {
      filesScannedCount += 1;
      const fullPath = path.join(migrationsDir, file);
      const sqlContent = readText(fullPath);
      if (!sqlContent) return;
      const relPath = relativeToRoot(rootDir, fullPath);
      destructiveRegexes.forEach(({ pattern, name }) => {
        let match;
        pattern.lastIndex = 0;
        while ((match = pattern.exec(sqlContent)) !== null) {
          findings.push({
            ruleId: 'MIG-SAFE-002',
            severity: 'error',
            category: 'migration',
            file: relPath,
            line: lineOfIndex(sqlContent, match.index),
            message: `Destructive or breaking SQL statement (${name}) detected in migration file.`,
            evidence: sqlContent.slice(Math.max(0, match.index - 20), match.index + 60).replace(/\s+/g, ' ').trim(),
            remediation: 'Avoid dropping/renaming tables or columns on live systems. Use additive columns plus a deprecation path so offline clients keep syncing.',
          });
          if (match.index === pattern.lastIndex) pattern.lastIndex += 1;
        }
      });
    });
  }

  const filesScanned = filesScannedCount + (schemaSource ? 1 : 0) + (syncRulesSource ? 1 : 0);

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'migration-safety-audit',
    title: 'Migration Safety Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue: findings,
    notes: [
      'Statically audits the PowerSync client schema, sync rules, and SQL migrations for unsafe or drifting schema changes.',
    ],
    extraJson: {
      filesScanned,
      clientTables: Array.from(clientTables),
      syncedTables: Array.from(syncedTables),
    },
  });

  printSummary('migration-safety-audit', written.payload);

  return {
    ...written.payload,
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

if (require.main === module) {
  const result = runMigrationSafetyAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runMigrationSafetyAudit,
  extractSchemaTables,
  extractSyncedTables,
};
