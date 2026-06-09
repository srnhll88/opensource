#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { collectFiles, filterFilesByChangedFiles, resolveChangedFiles, buildSidecarPaths, inferSingleFeatureFromPaths, buildDocumentationPaths, buildRecommendedReadOrder, buildRepoSignals, REPORT_VERSION, SUITE_CONTRACT_VERSION } = require('../../_shared/audit_toolkit');
const { auditFeature: auditMigrationSyncParity } = require('../../feature-security-audit/scripts/lib/feature_migration_sync_audit');

let ts = null;
let tsLoadError = '';
try {
  ts = require('typescript');
} catch (_error) {
  tsLoadError = "TypeScript compiler API not found. Please run 'npm install typescript' in the project root.";
}

const DEFAULT_REPORT_DIR = '.security/reports';
const DEFAULT_FAIL_ON = 'critical';
const DEFAULT_MARKDOWN_LIMIT = 200;
const SOURCE_FILE_PATTERN = /\.(ts|tsx|js|jsx)$/i;
const RULE_METADATA = {
  'DEEP-SYNC-001': {
    category: 'sync-parity',
    severity: 'critical',
    message: 'PowerSync schema defines a column that does not exist in Supabase SQL migrations.',
  },
  'DEEP-SYNC-002': {
    category: 'sync-parity',
    severity: 'critical',
    message: 'Feature schema tables are not covered by SQL migrations.',
  },
  'DEEP-SYNC-003': {
    category: 'sync-parity',
    severity: 'critical',
    message: 'Feature schema tables are not covered by PowerSync sync rules.',
  },
  'DEEP-SYNC-004': {
    category: 'sync-registration',
    severity: 'high',
    message: 'Feature schema file exists but is not registered in database/schema.ts.',
  },
  'DEEP-SYNC-005': {
    category: 'sync-parity',
    severity: 'medium',
    message: 'PowerSync sync rules reference stale or schema-missing feature tables.',
  },
  'DEEP-SUPABASE-001': {
    category: 'silent-failure',
    severity: 'critical',
    message: 'Supabase mutation is awaited without explicit error handling.',
  },
  'DEEP-SUPABASE-002': {
    category: 'sync-identity',
    severity: 'high',
    message: 'Supabase insert or upsert is missing an explicit client-generated id.',
  },
  'DEEP-STATE-001': {
    category: 'render-thrash',
    severity: 'high',
    message: 'Zustand selector creates a new array without an equality function.',
  },
  'DEEP-REACT-001': {
    category: 'memory-leak',
    severity: 'high',
    message: 'Effect subscribes or starts an interval without a cleanup return.',
  },
  'DEEP-SUPABASE-003': {
    category: 'tenant-scope',
    severity: 'high',
    message: 'Supabase update or delete appears to be missing an explicit tenant filter.',
  },
  'DEEP-STATE-002': {
    category: 'persisted-pii',
    severity: 'high',
    message: 'Persisted Zustand state appears to include sensitive fields without an explicit partialize guard.',
  },
};

function printUsage() {
  console.log(
    'Usage: node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature=<feature-name|features/path> [--feature-dir=<path>] [--report-dir=<path>] [--output=<json-path>] [--fail-on=none|critical|high|medium] [--changed-files=<csv>] [--changed-files-file=<path>] [--root=<path>]'
  );
}

function toRelative(rootDir, targetPath) {
  return String(path.relative(rootDir, targetPath)).replace(/\\/g, '/');
}

function ensureDirForFile(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getLineNumber(source, index) {
  if (index <= 0) return 1;
  return source.slice(0, index).split(/\r?\n/).length;
}

function safeNodeText(node, sourceFile) {
  try {
    return node.getText(sourceFile);
  } catch (_error) {
    return '';
  }
}

function lineOf(node, sourceFile) {
  try {
    return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
  } catch (_error) {
    return 1;
  }
}

function scriptKindFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.ts') return ts.ScriptKind.TS;
  if (ext === '.tsx') return ts.ScriptKind.TSX;
  if (ext === '.jsx') return ts.ScriptKind.JSX;
  return ts.ScriptKind.JS;
}

function walk(node, visitor) {
  visitor(node);
  ts.forEachChild(node, (child) => walk(child, visitor));
}

function createSourceFile(filePath, sourceText) {
  return ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, scriptKindFor(filePath));
}

function getOuterChainText(node, sourceFile) {
  let current = node;

  while (current.parent) {
    const parent = current.parent;
    if (ts.isPropertyAccessExpression(parent) || ts.isElementAccessExpression(parent)) {
      current = parent;
      continue;
    }
    if (ts.isCallExpression(parent) && parent.expression === current) {
      current = parent;
      continue;
    }
    break;
  }

  return safeNodeText(current, sourceFile);
}

function normalizeFeatureArg(value) {
  return String(value || '').replace(/\\/g, '/').replace(/^\.?\//, '').replace(/\/+$/, '');
}

function parseArgs(argv) {
  const args = {
    feature: '',
    featureDir: '',
    reportDir: DEFAULT_REPORT_DIR,
    output: '',
    failOn: DEFAULT_FAIL_ON,
    root: '',
    changedFiles: [],
    changedFilesFile: '',
  };

  for (let index = 0; index < argv.length; index += 1) {
    const raw = argv[index];
    if (raw === '--help' || raw === '-h') {
      args.help = true;
      continue;
    }
    if (raw === '--feature' && argv[index + 1]) {
      args.feature = argv[index + 1];
      index += 1;
      continue;
    }
    if (raw === '--feature-dir' && argv[index + 1]) {
      args.featureDir = argv[index + 1];
      index += 1;
      continue;
    }
    if (raw === '--report-dir' && argv[index + 1]) {
      args.reportDir = argv[index + 1] || DEFAULT_REPORT_DIR;
      index += 1;
      continue;
    }
    if ((raw === '--output' || raw === '--json') && argv[index + 1]) {
      args.output = argv[index + 1];
      index += 1;
      continue;
    }
    if (raw === '--fail-on' && argv[index + 1]) {
      args.failOn = String(argv[index + 1] || '').toLowerCase();
      index += 1;
      continue;
    }
    if (raw === '--root' && argv[index + 1]) {
      args.root = argv[index + 1];
      index += 1;
      continue;
    }
    if (raw === '--changed-files' && argv[index + 1]) {
      args.changedFiles = String(argv[index + 1] || '').split(',').map((part) => part.trim()).filter(Boolean);
      index += 1;
      continue;
    }
    if (raw === '--changed-files-file' && argv[index + 1]) {
      args.changedFilesFile = argv[index + 1];
      index += 1;
      continue;
    }

    const separator = raw.indexOf('=');
    if (separator < 0) continue;
    const key = raw.slice(0, separator);
    const value = raw.slice(separator + 1);
    if (key === '--feature') args.feature = value;
    if (key === '--feature-dir') args.featureDir = value;
    if (key === '--report-dir') args.reportDir = value || DEFAULT_REPORT_DIR;
    if (key === '--output' || key === '--json') args.output = value;
    if (key === '--fail-on') args.failOn = String(value || '').toLowerCase();
    if (key === '--root') args.root = value;
    if (key === '--changed-files') args.changedFiles = String(value || '').split(',').map((part) => part.trim()).filter(Boolean);
    if (key === '--changed-files-file') args.changedFilesFile = value;
  }

  if (!['none', 'critical', 'high', 'medium'].includes(args.failOn)) {
    args.failOn = DEFAULT_FAIL_ON;
  }

  return args;
}
function featureNameCandidates(featureName) {
  const raw = String(featureName || '').trim();
  const strippedVersion = raw.replace(/[-_]?v\d+$/i, '');
  const camelCase = (value) =>
    String(value || '')
      .split(/[^A-Za-z0-9]+/)
      .filter(Boolean)
      .map((part, index) =>
        index === 0 ? part.charAt(0).toLowerCase() + part.slice(1) : part.charAt(0).toUpperCase() + part.slice(1)
      )
      .join('');

  return Array.from(
    new Set([
      raw,
      strippedVersion,
      raw.replace(/-/g, ''),
      strippedVersion.replace(/-/g, ''),
      camelCase(raw),
      camelCase(strippedVersion),
    ].filter(Boolean))
  );
}

function resolveFeatureDirectory(rootDir, featureArg) {
  const normalized = normalizeFeatureArg(featureArg);
  if (!normalized) return null;

  const directPath = path.isAbsolute(featureArg) ? featureArg : path.join(rootDir, normalized);
  if (fs.existsSync(directPath) && fs.statSync(directPath).isDirectory()) {
    return directPath;
  }

  const featurePath = path.join(rootDir, 'features', normalized);
  if (fs.existsSync(featurePath) && fs.statSync(featurePath).isDirectory()) {
    return featurePath;
  }

  return null;
}

function resolveSchemaPath(rootDir, featureName) {
  const schemaDir = path.join(rootDir, 'database', 'schemas');
  if (!fs.existsSync(schemaDir)) return null;

  const availableFiles = fs.readdirSync(schemaDir, { withFileTypes: true });
  const candidates = new Set(featureNameCandidates(featureName).map((candidate) => `${candidate}.schema.ts`.toLowerCase()));

  for (const entry of availableFiles) {
    if (!entry.isFile()) continue;
    if (!candidates.has(entry.name.toLowerCase())) continue;
    return path.join(schemaDir, entry.name);
  }
  return null;
}

function loadSqlColumns(sqlDir) {
  const sqlColumnsMap = new Map();

  function traverse(dir) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const entryPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        traverse(entryPath);
        continue;
      }
      if (!entry.isFile() || !entry.name.endsWith('.sql')) continue;

      const text = fs.readFileSync(entryPath, 'utf8');
      const createRegex = /create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?([a-z0-9_]+)"?\s*\(([\s\S]*?)\);/gi;
      let match;
      while ((match = createRegex.exec(text)) !== null) {
        const tableName = match[1].toLowerCase();
        const body = match[2];
        if (!sqlColumnsMap.has(tableName)) sqlColumnsMap.set(tableName, new Set());
        const tableColumns = sqlColumnsMap.get(tableName);
        const lines = body.split('\n');
        for (const line of lines) {
          const cleaned = line.trim();
          const columnMatch = cleaned.match(/^"?([a-z0-9_]+)"?\s+/i);
          if (!columnMatch) continue;
          if (/^(?:PRIMARY\s+KEY|CONSTRAINT|UNIQUE|FOREIGN\s+KEY|CHECK)\b/i.test(cleaned)) continue;
          tableColumns.add(columnMatch[1].toLowerCase());
        }
      }
    }
  }

  traverse(sqlDir);
  return sqlColumnsMap;
}

function analyzeSchemaParity(schemaPath, sqlColumnsMap) {
  const findings = [];
  if (!schemaPath || !fs.existsSync(schemaPath) || sqlColumnsMap.size === 0) return findings;

  const schemaSource = fs.readFileSync(schemaPath, 'utf8');
  const tableRegex =
    /export\s+const\s+[A-Za-z0-9_]+\s*=\s*new\s+Table\s*\(\s*\{([\s\S]*?)\}\s*,\s*['"`]([a-z0-9_]+)['"`]/g;
  let tableMatch;

  while ((tableMatch = tableRegex.exec(schemaSource)) !== null) {
    const tableBody = tableMatch[1];
    const tableName = tableMatch[2].toLowerCase();
    if (!sqlColumnsMap.has(tableName)) continue;

    const dbColumns = sqlColumnsMap.get(tableName);
    const columnRegex = /([a-z0-9_]+)\s*:/gi;
    let columnMatch;

    while ((columnMatch = columnRegex.exec(tableBody)) !== null) {
      const localColumn = columnMatch[1].toLowerCase();
      if (dbColumns.has(localColumn)) continue;
      findings.push({
        ruleId: 'DEEP-SYNC-001',
        severity: RULE_METADATA['DEEP-SYNC-001'].severity,
        category: RULE_METADATA['DEEP-SYNC-001'].category,
        line: getLineNumber(schemaSource, columnMatch.index),
        message: `PowerSync schema defines column '${localColumn}' for table '${tableName}', but this column does not exist in Supabase SQL migrations.`,
        evidence: `Column: ${localColumn}`,
        file: schemaPath,
      });
    }
  }

  return findings;
}


function integrateMigrationSyncParity(rootDir, featureName, featureDir, findings) {
  const parity = auditMigrationSyncParity(rootDir, {
    feature: featureName,
    featureDir,
    migrations: ['database/migrations', 'database/migrations/local', 'database/migrations/bundles', 'database/migrations/supabase', 'database/migrations/supabase/migrated'],
    syncRules: 'database/sync-rules/sync-rules.yaml',
  });
  const ruleMap = {
    'MIG-FEATURE-001': 'DEEP-SYNC-002',
    'SYNC-FEATURE-001': 'DEEP-SYNC-003',
    'MIG-FEATURE-004': 'DEEP-SYNC-004',
    'SYNC-FEATURE-003': 'DEEP-SYNC-005',
  };

  for (const issue of parity.issues || []) {
    const ruleId = ruleMap[issue.code];
    if (!ruleId) continue;
    findings.push({
      ruleId,
      severity: RULE_METADATA[ruleId].severity,
      category: RULE_METADATA[ruleId].category,
      line: 1,
      message: issue.message,
      evidence: Array.isArray(issue.data) ? issue.data.join(', ') : '',
      file:
        ruleId === 'DEEP-SYNC-004'
          ? path.join(rootDir, 'database', 'schema.ts')
          : ruleId === 'DEEP-SYNC-003'
            ? path.join(rootDir, 'database', 'sync-rules', 'sync-rules.yaml')
            : featureDir,
    });
  }

  return parity;
}

function hasNearbyScopeFilter(callText) {
  const normalized = String(callText || '');
  return (
    /\.eq\s*\(\s*['"`]user_id['"`]\s*,/i.test(normalized) ||
    /\.match\s*\(\s*\{[\s\S]{0,120}user_id\s*:/i.test(normalized) ||
    /\.filter\s*\(\s*['"`]user_id['"`]\s*,/i.test(normalized) ||
    /\.or\s*\([^)]*user_id/i.test(normalized)
  );
}

function analyzeSupabaseErrorHandling(node, sourceFile, sourceText, pushFinding) {
  if (!ts.isCallExpression(node)) return;
  const callText = safeNodeText(node, sourceFile);
  if (!/supabase\s*\.\s*from\s*\(/.test(callText)) return;
  if (!/\.(insert|update|upsert|delete)\b/.test(callText)) return;
  if (/\.throwOnError\s*\(/.test(callText)) return;

  let parent = node.parent;
  let awaited = false;
  let handlesError = false;

  while (parent && !ts.isBlock(parent) && !ts.isSourceFile(parent)) {
    if (ts.isAwaitExpression(parent)) awaited = true;

    if (ts.isVariableDeclaration(parent)) {
      const declarationName = safeNodeText(parent.name, sourceFile);
      if (/\berror\b/.test(declarationName)) {
        handlesError = true;
      } else if (ts.isIdentifier(parent.name)) {
        const variableName = parent.name.text;
        const nextWindow = sourceText.slice(parent.end, parent.end + 500);
        if (new RegExp(`${variableName}\\s*\\.\\s*error\\b`).test(nextWindow)) {
          handlesError = true;
        }
      }
    }

    if (ts.isCallExpression(parent)) {
      const parentCallText = safeNodeText(parent, sourceFile);
      if (/\.catch\s*\(|\.then\s*\(/.test(parentCallText)) handlesError = true;
    }

    parent = parent.parent;
  }

  if (awaited && !handlesError) {
    pushFinding({
      ruleId: 'DEEP-SUPABASE-001',
      severity: RULE_METADATA['DEEP-SUPABASE-001'].severity,
      category: RULE_METADATA['DEEP-SUPABASE-001'].category,
      line: lineOf(node, sourceFile),
      message: RULE_METADATA['DEEP-SUPABASE-001'].message,
      evidence: callText.slice(0, 180),
    });
  }
}

function analyzeSupabaseLocalUUID(node, sourceFile, pushFinding) {
  if (!ts.isCallExpression(node)) return;

  const expressionText = safeNodeText(node.expression, sourceFile);
  if (!/\.insert$|\.upsert$/.test(expressionText)) return;

  const callText = safeNodeText(node, sourceFile);
  if (!/supabase\s*\.\s*from\b/i.test(callText) || !node.arguments || node.arguments.length === 0) return;

  const payload = node.arguments[0];
  const objectLiterals = [];
  if (ts.isObjectLiteralExpression(payload)) {
    objectLiterals.push(payload);
  }
  if (ts.isArrayLiteralExpression(payload)) {
    for (const element of payload.elements) {
      if (ts.isObjectLiteralExpression(element)) objectLiterals.push(element);
    }
  }
  if (objectLiterals.length === 0) return;

  for (const objectLiteral of objectLiterals) {
    const payloadSource = safeNodeText(objectLiteral, sourceFile);
    if (/\bid\s*:/.test(payloadSource)) continue;
    pushFinding({
      ruleId: 'DEEP-SUPABASE-002',
      severity: RULE_METADATA['DEEP-SUPABASE-002'].severity,
      category: RULE_METADATA['DEEP-SUPABASE-002'].category,
      line: lineOf(objectLiteral, sourceFile),
      message: RULE_METADATA['DEEP-SUPABASE-002'].message,
      evidence: payloadSource.slice(0, 180),
    });
  }
}

function analyzeZustandLoops(node, sourceFile, pushFinding) {
  if (!ts.isCallExpression(node)) return;
  const callText = safeNodeText(node.expression, sourceFile);
  if (!/^use[A-Za-z0-9_]*Store$/.test(callText)) return;
  if (!node.arguments || node.arguments.length === 0) return;

  const selectorArg = node.arguments[0];
  const selectorText = safeNodeText(selectorArg, sourceFile);
  if (!/\.(filter|map)\s*\(/.test(selectorText)) return;
  if (node.arguments.length > 1) return;

  pushFinding({
    ruleId: 'DEEP-STATE-001',
    severity: RULE_METADATA['DEEP-STATE-001'].severity,
    category: RULE_METADATA['DEEP-STATE-001'].category,
    line: lineOf(node, sourceFile),
    message: RULE_METADATA['DEEP-STATE-001'].message,
    evidence: safeNodeText(node, sourceFile).slice(0, 180),
  });
}

function analyzeReactEffectCleanups(node, sourceFile, pushFinding) {
  if (!ts.isCallExpression(node)) return;

  const hookText = safeNodeText(node.expression, sourceFile);
  if (hookText !== 'useEffect' && hookText !== 'useFocusEffect') return;
  const effectBody = node.arguments && node.arguments[0];
  if (!effectBody) return;

  let hasSubscription = false;
  let hasReturn = false;
  let subscriptionEvidence = '';

  walk(effectBody, (child) => {
    if (ts.isCallExpression(child)) {
      const childCallText = safeNodeText(child.expression, sourceFile);
      if (
        childCallText.includes('.watch') ||
        childCallText.includes('.subscribe') ||
        childCallText === 'setInterval' ||
        childCallText.includes('.addEventListener')
      ) {
        hasSubscription = true;
        subscriptionEvidence = safeNodeText(child, sourceFile).slice(0, 120);
      }
    }
    if (ts.isReturnStatement(child)) {
      hasReturn = true;
    }
  });

  if (hasSubscription && !hasReturn) {
    pushFinding({
      ruleId: 'DEEP-REACT-001',
      severity: RULE_METADATA['DEEP-REACT-001'].severity,
      category: RULE_METADATA['DEEP-REACT-001'].category,
      line: lineOf(node, sourceFile),
      message: RULE_METADATA['DEEP-REACT-001'].message,
      evidence: subscriptionEvidence,
    });
  }
}

function analyzeSupabaseTenantScope(node, sourceFile, pushFinding) {
  if (!ts.isCallExpression(node)) return;
  const expressionText = safeNodeText(node.expression, sourceFile);
  if (!/\.update$|\.delete$/i.test(expressionText)) return;

  const chainText = getOuterChainText(node, sourceFile);
  if (!/supabase\s*\.\s*from\s*\(/.test(chainText)) return;
  if (hasNearbyScopeFilter(chainText)) return;

  pushFinding({
    ruleId: 'DEEP-SUPABASE-003',
    severity: RULE_METADATA['DEEP-SUPABASE-003'].severity,
    category: RULE_METADATA['DEEP-SUPABASE-003'].category,
    line: lineOf(node, sourceFile),
    message: RULE_METADATA['DEEP-SUPABASE-003'].message,
    evidence: chainText.slice(0, 180),
  });
}

function analyzePersistedPiiRisk(node, sourceFile, pushFinding) {
  if (!ts.isCallExpression(node)) return;
  const expressionText = safeNodeText(node.expression, sourceFile);
  if (expressionText !== 'persist') return;

  const callText = safeNodeText(node, sourceFile);
  if (!/AsyncStorage|createJSONStorage/i.test(callText)) return;
  if (/\bpartialize\s*:/.test(callText)) return;

  const criticalPattern = /\b(accessToken|refreshToken|token|session|password|secret)\b\s*:/i;
  const piiPattern = /\b(email|phone|address|birthDate|dob|ssn)\b\s*:/i;
  const match = callText.match(criticalPattern) || callText.match(piiPattern);
  if (!match) return;

  pushFinding({
    ruleId: 'DEEP-STATE-002',
    severity: RULE_METADATA['DEEP-STATE-002'].severity,
    category: RULE_METADATA['DEEP-STATE-002'].category,
    line: lineOf(node, sourceFile),
    message: RULE_METADATA['DEEP-STATE-002'].message,
    evidence: match[0],
  });
}

function dedupeFindings(findings) {
  const seen = new Set();
  return (findings || []).filter((finding) => {
    const key = [finding.ruleId, finding.file, finding.line, finding.evidence].join('|');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function runAudit(featureDir, rootDir, changedFiles = []) {
  const findings = [];
  const featureName = path.basename(featureDir);
  const sqlDir = path.join(rootDir, 'database', 'migrations');
  const schemaPath = resolveSchemaPath(rootDir, featureName);
  const sqlColumnsMap = loadSqlColumns(sqlDir);
  analyzeSchemaParity(schemaPath, sqlColumnsMap).forEach((finding) => findings.push(finding));
  const parityAudit = integrateMigrationSyncParity(rootDir, featureName, featureDir, findings);

  const sourceFiles = filterFilesByChangedFiles(
    rootDir,
    collectFiles(rootDir, [toRelative(rootDir, featureDir)], { includeTests: true, extensions: new Set(['.ts', '.tsx', '.js', '.jsx']) }),
    changedFiles
  );

  for (const entryPath of sourceFiles) {
    const sourceText = fs.readFileSync(entryPath, 'utf8');
    const sourceFile = createSourceFile(entryPath, sourceText);

    walk(sourceFile, (node) => {
      const pushFinding = (finding) =>
        findings.push({
          file: entryPath,
          ...finding,
        });
      analyzeSupabaseErrorHandling(node, sourceFile, sourceText, pushFinding);
      analyzeSupabaseLocalUUID(node, sourceFile, pushFinding);
      analyzeZustandLoops(node, sourceFile, pushFinding);
      analyzeReactEffectCleanups(node, sourceFile, pushFinding);
      analyzeSupabaseTenantScope(node, sourceFile, pushFinding);
      analyzePersistedPiiRisk(node, sourceFile, pushFinding);
    });
  }
  return {
    findings: dedupeFindings(findings),
    schemaPath,
    featureName,
    parityAudit,
  };
}

function buildSummary(findings) {
  const summary = {
    findingCount: findings.length,
    bySeverity: {},
    byRule: {},
    byCategory: {},
  };

  for (const finding of findings) {
    summary.bySeverity[finding.severity] = (summary.bySeverity[finding.severity] || 0) + 1;
    summary.byRule[finding.ruleId] = (summary.byRule[finding.ruleId] || 0) + 1;
    summary.byCategory[finding.category] = (summary.byCategory[finding.category] || 0) + 1;
  }

  return summary;
}

function buildRuleCatalog() {
  const rules = Object.entries(RULE_METADATA)
    .map(([ruleId, metadata]) => ({
      id: ruleId,
      ...metadata,
    }))
    .sort((left, right) => left.id.localeCompare(right.id));
  return {
    totalRules: rules.length,
    rules,
  };
}

function buildManualReviewPrompts(featureName) {
  return [
    `Trace parent-child creation flows in features/${featureName}/services and confirm offline rejection cannot leave orphan child rows or zombie local data.`,
    `Check sync rules and write paths for ${featureName} so local save failures surface visible user feedback instead of silent outbox stalls.`,
    `Review persisted state and AsyncStorage writes in ${featureName} for raw PII, tokens, or oversized blobs that should not survive in local storage.`,
    `Confirm update/delete flows in ${featureName} are tenant-scoped even if RLS exists, especially where direct Supabase mutations bypass PowerSync reads.`,
  ];
}

function buildOutputPaths(rootDir, featureName, args) {
  const defaultJsonPath = path.join(args.reportDir || DEFAULT_REPORT_DIR, `${featureName}-deep-audit.json`);
  const resolved = buildSidecarPaths(rootDir, args.output || defaultJsonPath, defaultJsonPath);
  return {
    jsonPath: resolved.jsonPath,
    markdownPath: resolved.markdownPath,
  };
}

function renderMarkdownReport(report) {
  const lines = [];
  lines.push(`# ${report.feature.toUpperCase()} Deep Audit`);
  lines.push('');
  lines.push(`- Report version: ${report.reportVersion || 'n/a'}`);
  lines.push(`- Generated: ${report.generatedAt}`);
  lines.push(`- Feature: ${report.feature}`);
  lines.push(`- Feature source: ${report.featureSource || 'feature-arg'}`);
  lines.push(`- Feature dir: ${report.featureDir}`);
  lines.push(`- Schema path: ${report.schemaPath || 'not found'}`);
  lines.push(`- Findings: ${report.summary.findingCount}`);
  lines.push('');

  lines.push('## Summary');
  lines.push('');
  lines.push('| Severity | Count |');
  lines.push('|---|---:|');
  for (const severity of ['critical', 'high', 'medium', 'warn']) {
    lines.push(`| ${severity} | ${report.summary.bySeverity[severity] || 0} |`);
  }

  if (Object.keys(report.summary.byRule).length > 0) {
    lines.push('');
    lines.push('## Top Rules');
    lines.push('');
    lines.push('| Rule | Count |');
    lines.push('|---|---:|');
    const topRules = Object.entries(report.summary.byRule).sort((left, right) => right[1] - left[1]);
    for (const [ruleId, count] of topRules.slice(0, 15)) {
      lines.push(`| ${ruleId} | ${count} |`);
    }
  }

  const findingsBySeverity = new Map();
  for (const severity of ['critical', 'high', 'medium', 'warn']) {
    findingsBySeverity.set(
      severity,
      report.findings.filter((finding) => finding.severity === severity)
    );
  }

  for (const severity of ['critical', 'high', 'medium', 'warn']) {
    const findings = findingsBySeverity.get(severity);
    if (!findings || findings.length === 0) continue;
    lines.push('');
    lines.push(`## ${severity.charAt(0).toUpperCase() + severity.slice(1)} Findings (${findings.length})`);
    lines.push('');
    for (const finding of findings.slice(0, DEFAULT_MARKDOWN_LIMIT)) {
      lines.push(`- [${finding.ruleId}] ${finding.message}`);
      lines.push(`  - File: ${finding.file}:${finding.line}`);
      lines.push(`  - Category: ${finding.category}`);
      lines.push(`  - Evidence: \`${finding.evidence}\``);
    }
  }

  lines.push('');
  lines.push('## Manual Review Prompts');
  lines.push('');
  for (const prompt of report.manualReviewPrompts) {
    lines.push(`- ${prompt}`);
  }

  lines.push('');
  lines.push('## Scanner Coverage');
  lines.push('');
  lines.push('- Supabase mutation error handling');
  lines.push('- Missing client-generated ids on insert/upsert');
  lines.push('- Zustand selector render-thrash patterns');
  lines.push('- Effect cleanup leaks');
  lines.push('- Tenant-scope mutation heuristics');
  lines.push('- Persisted PII risk heuristics');
  lines.push('- PowerSync schema vs Supabase migration drift');

  return `${lines.join('\n')}\n`;
}

function shouldFail(summary, failOn) {
  if (failOn === 'none') return false;
  if (failOn === 'critical') return (summary.bySeverity.critical || 0) > 0;
  if (failOn === 'high') return (summary.bySeverity.critical || 0) > 0 || (summary.bySeverity.high || 0) > 0;
  if (failOn === 'medium') {
    return (
      (summary.bySeverity.critical || 0) > 0 ||
      (summary.bySeverity.high || 0) > 0 ||
      (summary.bySeverity.medium || 0) > 0
    );
  }
  return false;
}

function runFeatureDeepAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? [...options.argv] : process.argv.slice(2);
  const args = parseArgs(argv);
  const rootDir = path.resolve(options.rootDir || args.root || process.cwd());
  args.changedFiles = resolveChangedFiles(rootDir, args);

  if (args.help) {
    printUsage();
    return { help: true, exitCode: 0 };
  }

  if (!ts) {
    return {
      help: false,
      exitCode: 1,
      error: tsLoadError || "TypeScript compiler API not found. Please run 'npm install typescript' in the project root.",
    };
  }

  const inferredFeature = !args.feature && !args.featureDir ? inferSingleFeatureFromPaths(args.changedFiles || []) : '';
  const requestedFeature = args.feature || args.featureDir || inferredFeature;
  if (!requestedFeature) {
    printUsage();
    return {
      help: false,
      exitCode: 1,
      error: 'Missing required --feature or inferable changed-files scope.',
    };
  }

  const featureDir = resolveFeatureDirectory(rootDir, args.featureDir || requestedFeature);
  if (!featureDir) {
    return {
      help: false,
      exitCode: 1,
      error: `Feature directory not found for "${requestedFeature}".`,
    };
  }

  const featureName = path.basename(featureDir);
  const featureSource = args.feature
    ? 'feature-arg'
    : args.featureDir
      ? 'feature-dir-arg'
      : inferredFeature
        ? 'changed-files'
        : 'resolved-path';
  const audit = runAudit(featureDir, rootDir, args.changedFiles);
  const findings = audit.findings.map((finding) => ({
    ...finding,
    file: toRelative(rootDir, finding.file),
  }));
  const summary = buildSummary(findings);
  const report = {
    reportVersion: REPORT_VERSION,
    suiteContractVersion: SUITE_CONTRACT_VERSION,
    skillId: 'feature-deep-audit',
    generatedAt: new Date().toISOString(),
    feature: featureName,
    featureSource,
    featureDir: toRelative(rootDir, featureDir),
    schemaPath: audit.schemaPath ? toRelative(rootDir, audit.schemaPath) : '',
    options: {
      failOn: args.failOn,
      reportDir: args.reportDir,
      output: args.output || '',
      changedFiles: args.changedFiles,
    },
    summary,
    findings,
    ruleCatalog: buildRuleCatalog(),
    manualReviewPrompts: buildManualReviewPrompts(featureName),
    parityAudit: audit.parityAudit || null,
  };

  const outputPaths = buildOutputPaths(rootDir, featureName, args);
  report.artifactPaths = {
    json: toRelative(rootDir, outputPaths.jsonPath),
    markdown: toRelative(rootDir, outputPaths.markdownPath),
  };
  report.documentationPaths = buildDocumentationPaths(rootDir, 'feature-deep-audit');
  report.recommendedReadOrder = buildRecommendedReadOrder(rootDir, 'feature-deep-audit');
  report.repoSignals = buildRepoSignals(rootDir);
  ensureDirForFile(outputPaths.jsonPath);
  fs.writeFileSync(outputPaths.jsonPath, JSON.stringify(report, null, 2), 'utf8');
  ensureDirForFile(outputPaths.markdownPath);
  fs.writeFileSync(outputPaths.markdownPath, renderMarkdownReport(report), 'utf8');

  console.log(`[feature:deep-audit] Feature: ${featureName}`);
  console.log(`[feature:deep-audit] Findings: ${summary.findingCount}`);
  console.log(`[feature:deep-audit] Critical: ${summary.bySeverity.critical || 0}`);
  console.log(`[feature:deep-audit] High: ${summary.bySeverity.high || 0}`);
  console.log(`[feature:deep-audit] JSON: ${toRelative(rootDir, outputPaths.jsonPath)}`);
  console.log(`[feature:deep-audit] Markdown: ${toRelative(rootDir, outputPaths.markdownPath)}`);

  const sortedRules = Object.entries(summary.byRule)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 8);
  if (sortedRules.length > 0) {
    console.log('[feature:deep-audit] Top rules:');
    for (const [ruleId, count] of sortedRules) {
      console.log(`  - ${ruleId}: ${count}`);
    }
  }

  return {
    help: false,
    exitCode: shouldFail(summary, args.failOn) ? 2 : 0,
    outputPath: outputPaths.jsonPath,
    markdownReportPath: outputPaths.markdownPath,
    jsonPath: outputPaths.jsonPath,
    markdownPath: outputPaths.markdownPath,
    report,
  };
}

function main() {
  const run = runFeatureDeepAudit({
    argv: process.argv.slice(2),
  });

  if (run && run.error) {
    console.error(run.error);
  }

  if (run && Number.isInteger(run.exitCode)) {
    process.exit(run.exitCode);
  }
}

module.exports = {
  RULE_METADATA,
  printUsage,
  runFeatureDeepAudit,
};

if (require.main === module) {
  main();
}
