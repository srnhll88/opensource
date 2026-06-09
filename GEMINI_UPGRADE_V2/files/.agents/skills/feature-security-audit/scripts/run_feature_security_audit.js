#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { filterFilesByChangedFiles, resolveChangedFiles, buildDocumentationPaths, buildRecommendedReadOrder, buildRepoSignals, REPORT_VERSION, SUITE_CONTRACT_VERSION } = require('../../_shared/audit_toolkit');
const { getAstSecurityFindings } = require('./lib/security_ast_core');
const { auditFeature: auditFeatureParity } = require('./lib/feature_migration_sync_audit');

const SEVERITY_ORDER = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1,
};

const SEVERITY_WEIGHT = {
  critical: 40,
  high: 14,
  medium: 5,
  low: 2,
  info: 1,
};

const FEATURE_ID_ALIASES = {
  'activities-v2': 'activities',
  'home-property': 'homeProperty',
  'learning-v2': 'learning',
};

const TRANSLATION_ALIASES = {
  'activities-v2': 'activities',
  'home-property': 'homeProperty',
  'learning-v2': 'learning',
};

const SCHEMA_FILE_ALIASES = {
  'activities-v2': 'activities.schema.ts',
  'home-property': 'homeProperty.schema.ts',
};

const RLS_TEST_ALIASES = {
  'activities-v2': 'activities',
};

const TABLE_PREFIX_ALIASES = {
  activities: ['activities', 'activity_', 'recurring_'],
  'activities-v2': ['activities', 'activity_', 'recurring_'],
  books: ['books', 'book_'],
  budget: ['budget', 'budgets', 'bill', 'financial_', 'transaction_'],
  goals: ['goal_', 'goals', 'habit_', 'routine_'],
  children: ['children', 'child_'],
  inventory: ['inventory_'],
  'learning-v2': ['learning_', 'learning_goals_v2', 'learning_sessions_v2'],
  lifemoments: ['moment_', 'moments', 'life_moments'],
  notes: ['notes'],
  places: ['places', 'place_'],
  planner: ['planner_'],
  counters: ['counter_', 'counters'],
  pets: ['pets', 'pet_'],
  media: ['media_'],
  diet: ['diet_', 'food_'],
  workout: ['workout_'],
  health: ['health_'],
  documents: ['document_', 'documents'],
  vehicles: ['vehicle_', 'vehicles'],
  recipes: ['recipe_', 'recipes', 'meal_'],
  sleep: ['sleep_'],
  garden: ['garden_'],
  career: ['career_'],
  wardrobe: ['wardrobe_'],
  subscriptions: ['subscription_', 'subscriptions'],
  wishlists: ['wish_', 'wishlist_'],
};

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.sql', '.yaml', '.yml']);
const SAFE_SQL_FRAGMENT_REGEX =
  /^(?:[A-Z][A-Z0-9_]*(?:_SQL|_CLAUSE|_CLAUSES|_FRAGMENT|_FRAGMENTS|_EXPR|_COLUMN|_COLUMNS|_PLACEHOLDERS)|[a-zA-Z0-9_$.]+\s*\.sql|[a-zA-Z0-9_$.]+(?:Sql|SQL|Clause|Clauses|Fragment|Fragments|Expr(?:ession)?|Placeholders)\b|getLocalDateExpression\s*\([^)]*\)|getLocalTimeExpression\s*\([^)]*\)|buildNotDeletedClause\s*\([^)]*\)|buildOrderByClause\s*\([^)]*\)|appendOrderBy\s*\([^)]*\)|buildLimitClause\s*\([^)]*\)|buildOffsetClause\s*\([^)]*\)|buildPaginationClause\s*\([^)]*\)|buildMultiRowPlaceholders\s*\([^)]*\)|[a-zA-Z0-9_$.]+\.map\(\(\)\s*=>\s*['"`]\?['"`]\)\.join\([^)]*\)|[a-zA-Z0-9_$.]+\.join\([^)]*\)|[^?]+\?\s*['"`][^'"`]*['"`]\s*:\s*['"`][^'"`]*['"`])$/i;
const SAFE_SQL_ALLOWLIST_HINT_REGEX = /(?:ALLOWED_|ALLOWLIST|SAFE_|STATIC_|VALID_)[A-Z0-9_]*(?:_COLUMNS?|_FIELDS?|_FRAGMENTS?|_SETTERS?|_CLAUSES?|_ORDER_BY|_PLACEHOLDERS)?/i;
const SUSPICIOUS_SQL_FRAGMENT_HINT_REGEX = /\b(?:raw|unsafe|request|payload|input|search|sort|order|param|userProvided)\b/i;

function printUsage() {
  console.error(
    'Usage: node .agents/skills/feature-security-audit/scripts/run_feature_security_audit.js --feature=<name> [--root=<path>] [--strict] [--include-tests] [--report-dir=<path>] [--changed-files=<csv>] [--changed-files-file=<path>]'
  );
}

function parseArgs(argv) {
  const args = {
    feature: '',
    root: process.cwd(),
    strict: false,
    includeTests: false,
    reportDir: '',
    changedFiles: [],
    changedFilesFile: '',
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--feature' || arg === '-f') {
      args.feature = argv[index + 1] || '';
      index += 1;
      continue;
    }
    if (arg.startsWith('--feature=')) {
      args.feature = arg.slice('--feature='.length);
      continue;
    }
    if (arg === '--root') {
      args.root = argv[index + 1] || args.root;
      index += 1;
      continue;
    }
    if (arg.startsWith('--root=')) {
      args.root = arg.slice('--root='.length);
      continue;
    }
    if (arg === '--strict') {
      args.strict = true;
      continue;
    }
    if (arg === '--include-tests') {
      args.includeTests = true;
      continue;
    }
    if (arg === '--report-dir') {
      args.reportDir = argv[index + 1] || '';
      index += 1;
      continue;
    }
    if (arg.startsWith('--report-dir=')) {
      args.reportDir = arg.slice('--report-dir='.length);
      continue;
    }
    if (arg === '--changed-files') {
      args.changedFiles = String(argv[index + 1] || '').split(',').map((part) => part.trim()).filter(Boolean);
      index += 1;
      continue;
    }
    if (arg.startsWith('--changed-files=')) {
      args.changedFiles = arg.slice('--changed-files='.length).split(',').map((part) => part.trim()).filter(Boolean);
      continue;
    }
    if (arg === '--changed-files-file') {
      args.changedFilesFile = argv[index + 1] || '';
      index += 1;
      continue;
    }
    if (arg.startsWith('--changed-files-file=')) {
      args.changedFilesFile = arg.slice('--changed-files-file='.length);
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      args.help = true;
      continue;
    }
  }

  return args;
}

function normalizePath(inputPath) {
  return path.resolve(inputPath);
}

function toRelativePath(root, filePath) {
  return path.relative(root, filePath).replace(/\\/g, '/');
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getLineNumber(source, index) {
  if (index <= 0) return 1;
  return source.slice(0, index).split(/\r?\n/).length;
}

function safeReadFile(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (_error) {
    return '';
  }
}

function safeReadJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (_error) {
    return null;
  }
}

function wildcardToRegExp(pattern) {
  const escaped = String(pattern || '')
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`, 'i');
}

function matchesPattern(value, pattern) {
  if (!pattern) return false;
  if (pattern === '*') return true;
  return wildcardToRegExp(pattern).test(String(value || ''));
}

function isObjectRecord(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function getSuppressionSection(rawSection) {
  if (Array.isArray(rawSection)) {
    return {
      defaults: {},
      entries: rawSection,
    };
  }

  if (!isObjectRecord(rawSection)) {
    return {
      defaults: {},
      entries: [],
    };
  }

  return {
    defaults: isObjectRecord(rawSection.defaults) ? rawSection.defaults : {},
    entries: Array.isArray(rawSection.entries) ? rawSection.entries : [],
  };
}

function parseSuppressionExpiry(value) {
  const text = String(value || '').trim();
  if (!text) return Number.NaN;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return Date.parse(`${text}T23:59:59.999Z`);
  }
  return Date.parse(text);
}

function createSuppressionLocator(rawSource) {
  let cursor = 0;

  return (entry) => {
    const tokens = [
      entry.file ? `"file": ${JSON.stringify(entry.file)}` : '',
      entry.reason ? `"reason": ${JSON.stringify(entry.reason)}` : '',
      entry.category ? `"category": ${JSON.stringify(entry.category)}` : '',
    ].filter(Boolean);

    for (const token of tokens) {
      const foundAt = rawSource.indexOf(token, cursor);
      if (foundAt >= 0) {
        cursor = foundAt + token.length;
        return getLineNumber(rawSource, foundAt);
      }
    }

    return 1;
  };
}

function loadSuppressions(root, feature) {
  const suppressionsPath = path.join(root, '.security', 'feature-security-audit-suppressions.json');
  if (!fs.existsSync(suppressionsPath)) {
    return {
      suppressionsPath,
      entries: [],
      governanceFindings: [],
    };
  }

  const rawSource = safeReadFile(suppressionsPath);
  let raw;
  try {
    raw = JSON.parse(rawSource);
  } catch (_error) {
    return {
      suppressionsPath,
      entries: [],
      governanceFindings: [
        {
          severity: 'high',
          category: 'suppression-config-invalid',
          filePath: suppressionsPath,
          line: 1,
          message: 'Feature security suppression file is not valid JSON.',
          evidence: toRelativePath(root, suppressionsPath),
          confidence: 'high',
          fix: 'Repair `.security/feature-security-audit-suppressions.json` and keep each suppression explicitly documented.',
          scope: 'governance',
          detection: 'governance',
        },
      ],
    };
  }

  const locateLine = createSuppressionLocator(rawSource);
  const governanceFindings = [];
  const activeEntries = [];
  const now = Date.now();
  const topDefaults = isObjectRecord(raw.defaults) ? raw.defaults : {};
  const featureDefaults =
    raw.featureDefaults && isObjectRecord(raw.featureDefaults[feature]) ? raw.featureDefaults[feature] : {};
  const allSection = getSuppressionSection(raw.all);
  const featureSection = getSuppressionSection(raw.features && raw.features[feature]);

  function pushGovernanceFinding(entry, category, severity, message, fix) {
    governanceFindings.push({
      severity,
      category,
      filePath: suppressionsPath,
      line: locateLine(entry),
      message,
      evidence: entry.file || entry.category || toRelativePath(root, suppressionsPath),
      confidence: 'high',
      fix,
      scope: 'governance',
      detection: 'governance',
    });
  }

  function normalizeEntries(entries, inheritedDefaults) {
    for (const entry of entries) {
      if (!isObjectRecord(entry)) {
        governanceFindings.push({
          severity: 'medium',
          category: 'suppression-config-invalid',
          filePath: suppressionsPath,
          line: 1,
          message: 'Suppression entry must be a JSON object.',
          evidence: toRelativePath(root, suppressionsPath),
          confidence: 'high',
          fix: 'Replace malformed suppression values with objects containing category/file/line/reason metadata.',
          scope: 'governance',
          detection: 'governance',
        });
        continue;
      }

      const normalized = {
        ...entry,
        owner: String(entry.owner || inheritedDefaults.owner || '').trim(),
        expires_at: String(entry.expires_at || inheritedDefaults.expires_at || '').trim(),
      };

      let valid = true;

      if (!String(normalized.reason || '').trim()) {
        valid = false;
        pushGovernanceFinding(
          entry,
          'suppression-missing-reason',
          'medium',
          'Suppression is missing a concrete reason.',
          'Add a short, specific justification for why the finding is safe or intentionally deferred.'
        );
      }

      if (!normalized.owner) {
        valid = false;
        pushGovernanceFinding(
          entry,
          'suppression-missing-owner',
          'medium',
          'Suppression is missing an owner.',
          'Add `owner` so there is a clear accountable team or person for revalidation.'
        );
      }

      if (!normalized.expires_at) {
        valid = false;
        pushGovernanceFinding(
          entry,
          'suppression-missing-expiry',
          'medium',
          'Suppression is missing an expiration date.',
          'Add `expires_at` in ISO-8601 format so the suppression is re-reviewed on a concrete date.'
        );
      } else {
        const expiryTime = parseSuppressionExpiry(normalized.expires_at);
        if (!Number.isFinite(expiryTime)) {
          valid = false;
          pushGovernanceFinding(
            entry,
            'suppression-invalid-expiry',
            'medium',
            'Suppression expiration date is not a valid ISO-8601 date.',
            'Use `YYYY-MM-DD` or a full ISO timestamp for `expires_at`.'
          );
        } else if (expiryTime < now) {
          valid = false;
          pushGovernanceFinding(
            entry,
            'suppression-expired',
            'high',
            `Suppression expired on ${normalized.expires_at}.`,
            'Remove or renew the suppression only after revalidating the underlying finding.'
          );
        }
      }

      if (valid) {
        activeEntries.push(normalized);
      }
    }
  }

  normalizeEntries(allSection.entries, {
    ...topDefaults,
    ...allSection.defaults,
  });
  normalizeEntries(featureSection.entries, {
    ...topDefaults,
    ...featureDefaults,
    ...featureSection.defaults,
  });

  return {
    suppressionsPath,
    entries: activeEntries,
    governanceFindings,
  };
}

function loadRlsAllowlist(root) {
  const allowlistPath = path.join(root, '.security', 'rls-allowlist.json');
  if (!fs.existsSync(allowlistPath)) {
    return {
      permissivePolicyTablesAllowed: new Set(),
    };
  }

  try {
    const payload = JSON.parse(fs.readFileSync(allowlistPath, 'utf8'));
    return {
      permissivePolicyTablesAllowed: new Set(
        Array.isArray(payload.permissivePolicyTablesAllowed)
          ? payload.permissivePolicyTablesAllowed.map((value) =>
              String(value || '').replace(/"/g, '').split('.').pop().trim().toLowerCase()
            )
          : []
      ),
    };
  } catch (_error) {
    return {
      permissivePolicyTablesAllowed: new Set(),
    };
  }
}

function shouldSuppressByConfig(finding, suppressions) {
  for (const suppression of suppressions) {
    const categoryMatch =
      !suppression.category || suppression.category === '*' || suppression.category === finding.category;
    if (!categoryMatch) continue;

    const severityMatch =
      !suppression.severity || suppression.severity === '*' || suppression.severity === finding.severity;
    if (!severityMatch) continue;

    const fileMatch = !suppression.file || matchesPattern(finding.file, suppression.file);
    if (!fileMatch) continue;

    const lineMatch =
      suppression.line === undefined ||
      suppression.line === null ||
      Number(suppression.line) === Number(finding.line);
    if (!lineMatch) continue;

    return true;
  }

  return false;
}

function shouldSuppressByInlineAnnotation(source, line, category) {
  if (!source) return false;
  const lines = source.split(/\r?\n/);
  const start = Math.max(1, Number(line || 1) - 2);
  const end = Math.min(lines.length, Number(line || 1));
  const annotationRegex = /security-audit-ignore(?:\s*:\s*([a-z0-9\-_,\s*]+))?/i;

  for (let lineNumber = start; lineNumber <= end; lineNumber += 1) {
    const text = lines[lineNumber - 1] || '';
    const match = text.match(annotationRegex);
    if (!match) continue;

    const categories = (match[1] || '')
      .split(',')
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);

    if (categories.length === 0 || categories.includes('*') || categories.includes(String(category).toLowerCase())) {
      return true;
    }
  }

  return false;
}

function collectFilesRecursive(rootDir, fileExtensions) {
  if (!fs.existsSync(rootDir)) return [];
  const output = [];
  const stack = [rootDir];

  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
        continue;
      }
      if (!entry.isFile()) continue;
      if (fileExtensions.has(path.extname(entry.name).toLowerCase())) {
        output.push(fullPath);
      }
    }
  }

  return output.sort();
}

function resolveFeatureId(feature) {
  return FEATURE_ID_ALIASES[feature] || feature;
}

function resolveTranslationName(feature) {
  return TRANSLATION_ALIASES[feature] || feature;
}

function resolveSchemaFile(feature) {
  if (SCHEMA_FILE_ALIASES[feature]) return SCHEMA_FILE_ALIASES[feature];
  return `${feature}.schema.ts`;
}

function resolveRlsTestName(feature) {
  return RLS_TEST_ALIASES[feature] || feature;
}

function resolveTablePrefixes(feature) {
  if (TABLE_PREFIX_ALIASES[feature]) return TABLE_PREFIX_ALIASES[feature];
  const normalized = feature.replace(/-/g, '_');
  return [normalized, `${normalized}_`];
}

function matchesFeatureTable(tableName, prefixes) {
  const normalized = String(tableName || '').toLowerCase();
  return prefixes.some((prefix) => {
    const normalizedPrefix = prefix.toLowerCase();
    if (normalizedPrefix.endsWith('_')) {
      return normalized.startsWith(normalizedPrefix);
    }
    return normalized === normalizedPrefix || normalized.startsWith(`${normalizedPrefix}_`);
  });
}

function formatEvidence(raw) {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 220);
}

function isLikelySqlQuery(sqlText) {
  const compact = String(sqlText || '').replace(/\s+/g, ' ').trim();
  return /(?:SELECT\s+.+\s+FROM|INSERT\s+INTO|UPDATE\s+[a-zA-Z0-9_]+\s+SET|DELETE\s+FROM|WITH\s+[a-zA-Z0-9_]+\s+AS)/i.test(
    compact
  );
}

function isNoOpSqlQuery(sqlText) {
  return /\bwhere\s+1\s*=\s*0\b/i.test(String(sqlText || ''));
}

function isSqlLiteralContext(source, literalStartIndex) {
  const windowStart = Math.max(0, literalStartIndex - 220);
  const before = source.slice(windowStart, literalStartIndex);
  return (
    /(?:execute|get|getAll|getOptional|watch)\s*\(\s*$/i.test(before) ||
    /(?:const|let|var)\s+[a-zA-Z0-9_$]*(?:query|sql)[a-zA-Z0-9_$]*\s*=\s*$/i.test(before) ||
    /[a-zA-Z0-9_$]*(?:query|sql)\s*\+\=\s*$/i.test(before)
  );
}

function buildOwnerColumnPattern(ownerColumns) {
  const normalizedColumns = [...new Set((ownerColumns || []).filter(Boolean).map((column) => String(column).trim()))];
  const safeColumns = normalizedColumns.length > 0 ? normalizedColumns : ['user_id'];
  return safeColumns.map((column) => escapeRegExp(column)).join('|');
}

function sqlMentionsOwnerColumn(sqlText, ownerColumns) {
  return new RegExp(`\\b(?:${buildOwnerColumnPattern(ownerColumns)})\\b`, 'i').test(String(sqlText || ''));
}

function hasParentOwnershipConstraint(sqlText, ownerColumns = ['user_id']) {
  const normalized = String(sqlText || '');
  const ownerPattern = buildOwnerColumnPattern(ownerColumns);
  return (
    new RegExp(
      `\\b(?:in|exists)\\s*\\(\\s*select[\\s\\S]{0,600}\\b(?:${ownerPattern})\\s*=\\s*(?:\\?|bucket\\.user_id|auth\\.uid\\(\\))`,
      'i'
    ).test(normalized) ||
    new RegExp(`\\bjoin\\b[\\s\\S]{0,600}\\b(?:${ownerPattern})\\s*=\\s*(?:\\?|bucket\\.user_id|auth\\.uid\\(\\))`, 'i').test(
      normalized
    )
  );
}

function hasTenantScopePredicate(sqlText, ownerColumns = ['user_id']) {
  const normalized = String(sqlText || '');
  const ownerPattern = buildOwnerColumnPattern(ownerColumns);
  return new RegExp(
    `(?:\\b(?:[a-z_]+\\.)?(?:${ownerPattern})\\s*=\\s*(?:\\?|bucket\\.user_id|auth\\.uid\\(\\))|\\bbucket\\.user_id\\b|\\bauth\\.uid\\(\\)|\\b(?:[a-z_]+\\.)?(?:${ownerPattern})\\s+is\\s+null\\b)`,
    'i'
  ).test(normalized);
}

function findAssignedExpression(source, identifier) {
  if (!/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(identifier)) {
    return '';
  }

  const declarationRegex = new RegExp(
    `\\b(?:const|let|var)\\s+${escapeRegExp(identifier)}\\s*=\\s*([\\s\\S]{0,1400}?);`,
    'g'
  );
  let match;
  let assignedExpression = '';

  while ((match = declarationRegex.exec(source)) !== null) {
    assignedExpression = String(match[1] || '').trim();
    if (match.index === declarationRegex.lastIndex) {
      declarationRegex.lastIndex += 1;
    }
  }

  return assignedExpression;
}

function looksLikeAllowlistedSqlFragmentExpression(expression) {
  const normalized = String(expression || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return false;

  if (/^(?:['"`][^'"`$]*['"`]\s*(?:\+\s*['"`][^'"`$]*['"`]\s*)*)$/.test(normalized)) {
    return true;
  }

  if (
    /\.map\(\s*(?:\(\s*[^)]*\s*\)|[a-zA-Z_$][a-zA-Z0-9_$]*)\s*=>\s*['"`]\?['"`]\s*\)\.join\([^)]*\)/i.test(normalized)
  ) {
    return true;
  }

  if (
    SAFE_SQL_ALLOWLIST_HINT_REGEX.test(normalized) &&
    /\.map\(/i.test(normalized) &&
    /\.join\(/i.test(normalized) &&
    /(=\s*\?|['"`]\?['"`])/.test(normalized)
  ) {
    return true;
  }

  if (SAFE_SQL_ALLOWLIST_HINT_REGEX.test(normalized) && /\.join\(/i.test(normalized)) {
    return true;
  }

  if (/^[a-zA-Z0-9_$.]+\s*\?\s*['"`][^'"`]*['"`]\s*:\s*['"`][^'"`]*['"`]$/i.test(normalized)) {
    return true;
  }

  return false;
}

function isSafeSqlInterpolationExpression(source, expression) {
  const normalized = String(expression || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return false;

  if (SAFE_SQL_FRAGMENT_REGEX.test(normalized) && !SUSPICIOUS_SQL_FRAGMENT_HINT_REGEX.test(normalized)) {
    return true;
  }

  if (looksLikeAllowlistedSqlFragmentExpression(normalized)) {
    return true;
  }

  const identifierMatch = normalized.match(/^([a-zA-Z_$][a-zA-Z0-9_$]*)$/);
  if (!identifierMatch) {
    return false;
  }

  const assignedExpression = findAssignedExpression(source, identifierMatch[1]);
  if (!assignedExpression) {
    return false;
  }

  return looksLikeAllowlistedSqlFragmentExpression(assignedExpression);
}

function classifyInterpolationRisk(expressions, source = '') {
  let hasUnsafeExpression = false;
  let hasInputSensitiveExpression = false;
  const highRiskExprRegex = /input|search|query|sort|order|filter|column|raw|payload|request|param|unsafe/i;

  for (const expression of expressions) {
    const normalized = expression.replace(/\s+/g, ' ').trim();
    if (isSafeSqlInterpolationExpression(source, normalized)) {
      continue;
    }

    hasUnsafeExpression = true;
    if (highRiskExprRegex.test(normalized)) {
      hasInputSensitiveExpression = true;
    }
    break;
  }

  if (!hasUnsafeExpression) {
    return null;
  }

  if (hasInputSensitiveExpression) {
    return {
      severity: 'high',
      confidence: 'medium',
      message: 'SQL template interpolation detected with non-allowlisted expression.',
    };
  }

  return {
    severity: 'medium',
    confidence: 'medium',
    message: 'SQL template interpolation detected; verify SQL fragment allowlisting.',
  };
}

function collectSqlLiteralMatches(source) {
  const matches = [];
  const sqlLiteralRegex = /`[\s\S]*?`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g;
  let match;

  while ((match = sqlLiteralRegex.exec(source)) !== null) {
    const literal = match[0] || '';
    if (literal.length < 2) continue;
    matches.push({
      index: match.index,
      literal,
      quote: literal[0],
    });

    if (match.index === sqlLiteralRegex.lastIndex) {
      sqlLiteralRegex.lastIndex += 1;
    }
  }

  return matches;
}

function countTopLevelArrayItems(arrayLiteral) {
  const text = String(arrayLiteral || '').trim();
  if (!text.startsWith('[') || !text.endsWith(']')) return null;
  const inner = text
    .slice(1, -1)
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n\r]*/g, ' ')
    .trim();
  if (!inner) return 0;
  if (/\.\.\./.test(inner)) return null;

  let depthParen = 0;
  let depthBracket = 0;
  let depthBrace = 0;
  let quote = '';
  let escaped = false;
  let count = 0;
  let hasToken = false;

  for (let index = 0; index < inner.length; index += 1) {
    const char = inner[index];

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

    if (char === "'" || char === '"' || char === '`') {
      quote = char;
      hasToken = true;
      continue;
    }

    if (char === '(') depthParen += 1;
    else if (char === ')') depthParen -= 1;
    else if (char === '[') depthBracket += 1;
    else if (char === ']') depthBracket -= 1;
    else if (char === '{') depthBrace += 1;
    else if (char === '}') depthBrace -= 1;
    else if (char === ',' && depthParen === 0 && depthBracket === 0 && depthBrace === 0) {
      if (hasToken) count += 1;
      hasToken = false;
      continue;
    }

    if (!/\s/.test(char)) {
      hasToken = true;
    }
  }

  if (quote || depthParen !== 0 || depthBracket !== 0 || depthBrace !== 0) {
    return null;
  }

  if (hasToken) {
    count += 1;
  }

  return count;
}

function splitOrBranches(sqlTail) {
  const text = String(sqlTail || '');
  const parts = [];
  let depthParen = 0;
  let quote = '';
  let escaped = false;
  let tokenStart = 0;

  function isWordChar(char) {
    return /[A-Za-z0-9_]/.test(char || '');
  }

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === '\\') {
        escaped = true;
        continue;
      }
      if (char === quote) quote = '';
      continue;
    }

    if (char === "'" || char === '"' || char === '`') {
      quote = char;
      continue;
    }

    if (char === '(') depthParen += 1;
    else if (char === ')') depthParen = Math.max(0, depthParen - 1);

    const candidate = text.slice(index, index + 2).toLowerCase();
    const prevChar = index > 0 ? text[index - 1] : '';
    const nextChar = index + 2 < text.length ? text[index + 2] : '';
    if (depthParen === 0 && candidate === 'or' && !isWordChar(prevChar) && !isWordChar(nextChar)) {
      parts.push(text.slice(tokenStart, index));
      tokenStart = index + 2;
      index += 1;
    }
  }

  parts.push(text.slice(tokenStart));
  return parts.map((part) => part.trim()).filter(Boolean);
}

function getDefaultFix(category) {
  const fixes = {
    'hardcoded-secret': 'Move secret to secure environment config and remove from client code.',
    'dangerous-api': 'Remove dynamic code execution or fully isolate and sanitize all input paths.',
    'sql-interpolation': 'Replace interpolated SQL with parameterized query placeholders and params array.',
    'sql-interpolation-tainted': 'Do not interpolate user-controlled values into SQL templates; use placeholders and allowlisted fragments only.',
    'sql-concatenation': 'Build SQL with allowlisted identifiers and bound parameters only.',
    'sql-placeholder-mismatch': 'Ensure SQL placeholder count matches bound parameter count and avoid spread/implicit params for security-critical queries.',
    'missing-user-scope': 'Add tenant scope (`user_id = ?` or `bucket.user_id`) to the query.',
    'asyncstorage-sensitive': 'Store sensitive auth/session material in secure storage abstractions.',
    'sensitive-logging': 'Remove or gate sensitive logs behind dev-only conditions and redact data.',
    'unsafe-url-scheme': 'Validate URL scheme and reject `javascript:`, unsafe `data:` and local file URIs.',
    'unsafe-url-validation': 'Validate and allowlist URL hosts/schemes before calling openURL or rendering remote content.',
    'unsafe-html-render': 'Avoid raw HTML rendering or sanitize content with a strict allowlist sanitizer first.',
    'insecure-transport': 'Use HTTPS in production paths and keep HTTP only for local development endpoints.',
    'tls-verification-bypass': 'Do not disable TLS certificate verification (`rejectUnauthorized: false`) in runtime code.',
    'weak-crypto': 'Replace weak algorithms/modes (MD5/SHA1/ECB) with modern cryptography primitives.',
    'jwt-unsafe-usage': 'Do not trust JWT decode output without signature verification and claim validation.',
    'supabase-missing-scope': 'Add explicit tenant scope to Supabase queries (for example `.eq(\"user_id\", currentUserId)`).',
    'supabase-write-without-user-id': 'Ensure user-owned inserts/upserts include `user_id` or enforce ownership server-side.',
    'supabase-storage-public-url': 'Prefer private buckets with signed URLs for user-owned files; use public buckets only for intentionally public assets.',
    'supabase-storage-public-bucket': 'Switch the bucket to private unless the files are intentionally world-readable and non-sensitive.',
    'supabase-storage-missing-policy': 'Add storage.objects policies (or an explicit public-bucket declaration) for every bucket used by the feature.',
    'supabase-storage-long-lived-signed-url': 'Reduce signed URL TTL or rotate URLs per request unless long-lived access is explicitly required.',
    'webview-origin-wildcard': 'Restrict WebView origins to explicit trusted hosts or hardened inline-only content.',
    'webview-mixed-content': 'Disable mixed WebView content unless the compatibility requirement is documented and trusted.',
    'android-allow-backup': 'Disable Android backups or ensure strict backup/data extraction rules cover all locally stored sensitive data.',
    'ios-arbitrary-loads': 'Disable ATS arbitrary loads and keep iOS network exceptions explicit and minimal.',
    'missing-rls': 'Enable RLS for the table and add explicit least-privilege policies.',
    'missing-policy': 'Add explicit SELECT/INSERT/UPDATE/DELETE policies for intended principals.',
    'anon-write-grant': 'Remove anonymous write grants unless explicitly required and protected.',
    'permissive-policy': 'Replace permissive policy clauses (`USING (true)` / `WITH CHECK (true)`) with least-privilege predicates.',
    'security-definer-function': 'Avoid SECURITY DEFINER unless strictly required; if required, harden function search_path, ownership, and access checks.',
    'edge-function-open-service-role': 'Require verified request authentication before creating a service-role Supabase client in Edge Functions.',
    'edge-function-weak-auth': 'Do not trust header presence alone; validate the bearer token or shared secret before privileged operations.',
    'permissive-cors': 'Replace wildcard CORS configuration with an explicit trusted origin allowlist.',
    'sync-user-scope': 'Add `bucket.user_id` scope to user bucket query or move to global bucket intentionally.',
    'sync-user-scope-or': 'Review user bucket sync query OR-conditions; ensure no branch bypasses tenant isolation.',
    'powersync-parity-missing-migration': 'Keep feature schema tables backed by explicit Supabase migrations so sync and code remain consistent.',
    'powersync-parity-missing-sync-rule': 'Add missing feature tables to PowerSync sync rules with explicit tenant isolation.',
    'powersync-parity-inferred-table': 'Resolve stale or missing feature table references by aligning code, schema, migrations, and sync rules.',
    'powersync-schema-unresolved': 'Add the feature schema file or extend the audit alias mapping so PowerSync parity checks are authoritative.',
    'registry-summary-scope': 'Add `user_id = ?` scope to feature summary query in feature registry.',
    'route-contract': 'Align feature registry route and MainNavigator screen registrations.',
    'missing-schema': 'Add or map feature schema file in database/schemas.',
    'missing-sync-rules': 'Add feature tables to PowerSync sync rules with correct tenant isolation.',
    'missing-rls-test': 'Add `__tests__/security/rls/rls-<feature>.test.ts` for regression coverage.',
    'suppression-config-invalid': 'Repair `.security/feature-security-audit-suppressions.json` so each suppression is valid JSON with explicit metadata.',
    'suppression-missing-reason': 'Add a concrete justification explaining why the suppressed finding is safe or intentionally deferred.',
    'suppression-missing-owner': 'Add an accountable owner for the suppression so revalidation has a clear destination.',
    'suppression-missing-expiry': 'Add an `expires_at` ISO date so the suppression is automatically revisited.',
    'suppression-invalid-expiry': 'Use a valid ISO-8601 date or timestamp for `expires_at`.',
    'suppression-expired': 'Revalidate the underlying finding and either remove the suppression or renew it with a new explicit expiry.',
  };
  return fixes[category] || 'Apply least-privilege and input-safe patterns, then re-run the audit.';
}

function summarizeByCategory(findings) {
  const categories = new Map();
  for (const finding of findings) {
    const category = String(finding.category || 'unknown');
    if (!categories.has(category)) {
      categories.set(category, {
        category,
        total: 0,
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        info: 0,
      });
    }

    const current = categories.get(category);
    current.total += 1;
    if (Object.prototype.hasOwnProperty.call(current, finding.severity)) {
      current[finding.severity] += 1;
    }
  }

  return [...categories.values()].sort((left, right) => {
    if (right.total !== left.total) return right.total - left.total;
    return left.category.localeCompare(right.category);
  });
}

function calculateRiskScore(summary) {
  const weighted =
    (summary.critical || 0) * SEVERITY_WEIGHT.critical +
    (summary.high || 0) * SEVERITY_WEIGHT.high +
    (summary.medium || 0) * SEVERITY_WEIGHT.medium +
    (summary.low || 0) * SEVERITY_WEIGHT.low +
    (summary.info || 0) * SEVERITY_WEIGHT.info;

  // Smooth exponential scaling keeps score useful for both small and large features.
  return Math.round(100 * (1 - Math.exp(-weighted / 30)));
}

function riskBandFromScore(score) {
  const safeScore = Number(score || 0);
  if (safeScore >= 80) return 'critical';
  if (safeScore >= 60) return 'high';
  if (safeScore >= 35) return 'medium';
  if (safeScore > 0) return 'low';
  return 'none';
}

function findingNeedsManualReview(finding) {
  return (
    finding.severity === 'critical' ||
    finding.confidence !== 'high' ||
    finding.scope !== 'feature' ||
    finding.detection === 'parity'
  );
}

function manualReviewReasonForFinding(finding) {
  if (finding.severity === 'critical') {
    return 'Critical findings require manual confirmation and remediation ordering.';
  }
  if (finding.scope === 'app') {
    return 'App-wide hardening issue; coordinate fixes outside the feature folder before closing the finding.';
  }
  if (finding.scope === 'cross-cutting') {
    return 'Cross-cutting contract issue; verify feature, schema, sync, and navigation ownership before patching.';
  }
  if (finding.scope === 'governance') {
    return 'Audit-governance issue; repair the suppression contract before suppressing other findings.';
  }
  if (finding.detection === 'parity') {
    return 'Parity/inference finding; confirm schema, migration, and sync coverage before patching.';
  }
  if (finding.confidence === 'low') {
    return 'Low-confidence heuristic; verify exploitability before changing production code.';
  }
  return 'Non-deterministic finding; review the exact code path before patching.';
}

function buildManualReviewQueue(findings) {
  return findings
    .filter((finding) => findingNeedsManualReview(finding))
    .map((finding) => ({
      ...finding,
      reviewReason: manualReviewReasonForFinding(finding),
    }));
}

function sarifLevelForSeverity(severity) {
  switch (severity) {
    case 'critical':
    case 'high':
      return 'error';
    case 'medium':
    case 'low':
      return 'warning';
    default:
      return 'note';
  }
}

function sarifSecuritySeverity(severity) {
  switch (severity) {
    case 'critical':
      return '9.5';
    case 'high':
      return '8.0';
    case 'medium':
      return '5.5';
    case 'low':
      return '3.0';
    default:
      return '0.1';
  }
}

function humanizeCategory(category) {
  return String(category || '')
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function buildSarifReport({
  feature,
  generatedAt,
  findings,
  scannedFilesCount,
  summary,
  categorySummary,
  riskScore,
  riskBand,
  strict,
}) {
  const rules = [];
  const ruleIdSet = new Set();

  for (const finding of findings) {
    const ruleId = `feature-security-audit/${finding.category}`;
    if (ruleIdSet.has(ruleId)) continue;
    ruleIdSet.add(ruleId);
    rules.push({
      id: ruleId,
      name: finding.category,
      shortDescription: {
        text: humanizeCategory(finding.category),
      },
      fullDescription: {
        text: finding.message,
      },
      help: {
        text: finding.remediation || getDefaultFix(finding.category) || 'Review the finding and apply the documented remediation.',
      },
      properties: {
        category: finding.category,
        defaultSeverity: finding.severity,
        securitySeverity: sarifSecuritySeverity(finding.severity),
        tags: ['security', `feature:${feature}`, `severity:${finding.severity}`],
      },
    });
  }

  return {
    version: '2.1.0',
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    runs: [
      {
        tool: {
          driver: {
            name: 'feature-security-audit',
            version: '1.0.0',
            informationUri: '.agents/skills/feature-security-audit/SKILL.md',
            rules,
          },
        },
        automationDetails: {
          id: `feature-security-audit/${feature}`,
        },
        invocations: [
          {
            executionSuccessful: true,
            endTimeUtc: generatedAt,
            properties: {
              feature,
              strictMode: strict,
              scannedFilesCount,
              riskScore,
              riskBand,
              summary,
              categorySummary,
            },
          },
        ],
        results: findings.map((finding) => ({
          ruleId: `feature-security-audit/${finding.category}`,
          level: sarifLevelForSeverity(finding.severity),
          message: {
            text: `[${finding.severity}] ${finding.message}`,
          },
          locations: [
            {
              physicalLocation: {
                artifactLocation: {
                  uri: finding.file,
                },
                region: {
                  startLine: finding.line,
                },
              },
            },
          ],
          partialFingerprints: {
            primaryLocationLineHash: `${finding.category}|${finding.file}|${finding.line}|${finding.message}`,
          },
          properties: {
            severity: finding.severity,
            confidence: finding.confidence,
            category: finding.category,
            scope: finding.scope || 'feature',
            detection: finding.detection || 'regex',
            evidence: finding.evidence || '',
            remediation: finding.remediation || '',
            securitySeverity: sarifSecuritySeverity(finding.severity),
            manualReview: findingNeedsManualReview(finding),
            feature,
          },
        })),
        properties: {
          feature,
          generatedAt,
          riskScore,
          riskBand,
          reportVersion: REPORT_VERSION,
          suiteContractVersion: SUITE_CONTRACT_VERSION,
          skillId: 'feature-security-audit',
        },
      },
    ],
  };
}

function parseTableOwnershipMap(schemaSource) {
  const tableOwnershipMap = new Map();
  if (!schemaSource) return tableOwnershipMap;

  const tableRegex = /export\s+const\s+([a-zA-Z0-9_]+)\s*=\s*new\s+Table\s*\(\s*\{([\s\S]*?)\}\s*,/g;
  let match;
  while ((match = tableRegex.exec(schemaSource)) !== null) {
    const tableName = (match[1] || '').toLowerCase();
    const tableBody = match[2] || '';
    const ownerColumns = ['user_id', 'created_by', 'owner_id', 'host_id', 'sender_id', 'recipient_id'].filter(
      (column) => new RegExp(`\\b${escapeRegExp(column)}\\s*:`, 'i').test(tableBody)
    );
    tableOwnershipMap.set(tableName, {
      ownerColumns,
      hasOwnerColumn: ownerColumns.length > 0,
      primaryOwnerColumn: ownerColumns[0] || '',
    });
  }

  return tableOwnershipMap;
}

function collectKnownOwnerColumns(tableOwnershipMap) {
  const columns = new Set(['user_id']);
  for (const entry of tableOwnershipMap.values()) {
    for (const column of entry.ownerColumns || []) {
      if (column) {
        columns.add(String(column).trim());
      }
    }
  }
  return [...columns];
}

function unquoteStaticString(value) {
  const text = String(value || '').trim();
  if (text.length < 2) return '';
  const quote = text[0];
  if (![`'`, '"', '`'].includes(quote) || text[text.length - 1] !== quote) {
    return '';
  }
  return text.slice(1, -1);
}

function resolveStaticStringExpression(source, expression) {
  const text = String(expression || '').trim();
  const literal = unquoteStaticString(text);
  if (literal) return literal;

  const identifier = text.split('.').pop();
  if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(identifier)) {
    return '';
  }

  const patterns = [
    new RegExp(`\\bconst\\s+${escapeRegExp(identifier)}\\s*=\\s*(['"\`])([^\\r\\n]*?)\\1`, 'm'),
    new RegExp(
      `\\b(?:private|public|protected)?\\s*(?:static\\s+)?(?:readonly\\s+)?${escapeRegExp(identifier)}\\s*=\\s*(['"\`])([^\\r\\n]*?)\\1`,
      'm'
    ),
  ];

  for (const pattern of patterns) {
    const match = source.match(pattern);
    if (match) {
      return (match[2] || '').trim();
    }
  }

  return '';
}

function collectInvokedEdgeFunctions(source) {
  const functions = [];
  const invokeRegex = /\.functions\.invoke\s*\(\s*(['"`])([a-z0-9_-]+)\1/gi;
  let match;

  while ((match = invokeRegex.exec(source)) !== null) {
    functions.push({
      functionName: match[2],
      line: getLineNumber(source, match.index),
    });
  }

  return functions;
}

function extractObjectStringProperty(block, propertyName) {
  const safeProperty = escapeRegExp(propertyName);
  const patterns = [
    new RegExp(`${safeProperty}\\s*:\\s*'((?:\\\\'|[^'])*)'`, 'm'),
    new RegExp(`${safeProperty}\\s*:\\s*"((?:\\\\"|[^"])*)"`, 'm'),
    new RegExp(`${safeProperty}\\s*:\\s*\`([\\s\\S]*?)\``, 'm'),
  ];

  for (const pattern of patterns) {
    const match = block.match(pattern);
    if (match) {
      return (match[1] || '')
        .replace(/\\'/g, "'")
        .replace(/\\"/g, '"')
        .replace(/\\`/g, '`');
    }
  }

  return '';
}

function findFeatureRegistryEntry(registrySource, featureId) {
  const blockRegex = new RegExp(
    `\\{[\\s\\S]{0,2000}?\\bid\\s*:\\s*(['"\`])${escapeRegExp(featureId)}\\1[\\s\\S]{0,2000}?\\}`,
    'm'
  );
  const match = blockRegex.exec(registrySource);
  if (!match) {
    return null;
  }

  return {
    block: match[0],
    index: match.index,
  };
}

function hasNavigatorRouteRegistration(navigatorSource, routeName) {
  const safeRoute = escapeRegExp(routeName);
  const patterns = [
    new RegExp(
      `<[A-Za-z0-9_]+\\.Screen\\b[\\s\\S]{0,600}?\\bname\\s*=\\s*\\{\\s*['"\`]${safeRoute}['"\`]\\s*\\}`,
      'm'
    ),
    new RegExp(`<([A-Za-z0-9_]+\\.Screen)\\b[\\s\\S]{0,600}?\\bname\\s*=\\s*['"\`]${safeRoute}['"\`]`, 'm'),
    new RegExp(`\\bname\\s*:\\s*['"\`]${safeRoute}['"\`]`, 'm'),
  ];

  return patterns.some((pattern) => pattern.test(navigatorSource));
}

function collectStorageUsages(source) {
  const usages = [];
  const storageRegex = /storage\.from\(\s*([^)]+?)\s*\)([\s\S]{0,220}?)\.(getPublicUrl|createSignedUrls?|createSignedUrl)\s*\(([^)]*)\)/g;
  let match;

  while ((match = storageRegex.exec(source)) !== null) {
    const bucketExpression = match[1] || '';
    const method = match[3] || '';
    const args = match[4] || '';
    const bucketName = resolveStaticStringExpression(source, bucketExpression);
    const ttlMatch = /^createSignedUrls?$/i.test(method) ? args.match(/,\s*(\d{2,})\b/) : null;

    usages.push({
      bucketExpression: bucketExpression.trim(),
      bucketName,
      method,
      expiresInSeconds: ttlMatch ? Number.parseInt(ttlMatch[1], 10) : null,
      line: getLineNumber(source, match.index),
      evidence: match[0],
    });
  }

  return usages;
}

function analyzeStorageBucketSecurity(bucketName, migrationFiles, sourceCache) {
  const normalizedBucket = String(bucketName || '').trim();
  if (!normalizedBucket) {
    return {
      isDefined: false,
      isPublicBucket: false,
      hasPolicy: false,
      bucketFilePath: '',
      bucketLine: 1,
      policyFilePath: '',
      policyLine: 1,
    };
  }

  const bucketReferenceRegex = new RegExp(`['"\`]${escapeRegExp(normalizedBucket)}['"\`]`, 'i');
  const bucketInsertRegex = /insert\s+into\s+storage\.buckets[\s\S]{0,800}?values\s*\(([\s\S]{0,400}?)\)/gi;
  const policyRegex = new RegExp(
    `create\\s+policy[\\s\\S]{0,1200}?on\\s+storage\\.objects[\\s\\S]{0,800}?bucket_id\\s*=\\s*['"\`]${escapeRegExp(normalizedBucket)}['"\`]`,
    'i'
  );

  const result = {
    isDefined: false,
    isPublicBucket: false,
    hasPolicy: false,
    bucketFilePath: '',
    bucketLine: 1,
    policyFilePath: '',
    policyLine: 1,
  };

  for (const migrationFile of migrationFiles) {
    const source = sourceCache.get(migrationFile) || safeReadFile(migrationFile);
    if (!source) continue;

    let bucketMatch;
    while ((bucketMatch = bucketInsertRegex.exec(source)) !== null) {
      const block = bucketMatch[0] || '';
      if (!bucketReferenceRegex.test(block)) continue;
      result.isDefined = true;
      result.bucketFilePath = migrationFile;
      result.bucketLine = getLineNumber(source, bucketMatch.index);
      if (/\btrue\b/i.test(block)) {
        result.isPublicBucket = true;
      }
      break;
    }

    const policyMatch = policyRegex.exec(source);
    if (policyMatch) {
      result.hasPolicy = true;
      result.policyFilePath = migrationFile;
      result.policyLine = getLineNumber(source, policyMatch.index);
    }

    if (result.isDefined && result.hasPolicy) {
      break;
    }
  }

  return result;
}

function runEdgeFunctionChecks({ root, feature = '', tablePrefixes = [], referencedFunctions = new Set(), addFinding }) {
  const functionsDir = path.join(root, 'supabase', 'functions');
  const edgeFiles = collectFilesRecursive(functionsDir, new Set(['.ts', '.js']));

  for (const filePath of edgeFiles) {
    const source = safeReadFile(filePath);
    if (!source) continue;
    const functionName = path.basename(path.dirname(filePath));
    const normalizedFunctionName = functionName.replace(/-/g, '_').toLowerCase();
    const normalizedFeature = String(feature || '').replace(/-/g, '_').toLowerCase();
    const relevantByInvoke = referencedFunctions.has(functionName);
    const relevantByName =
      normalizedFunctionName.includes(normalizedFeature) ||
      tablePrefixes.some((prefix) => normalizedFunctionName.includes(String(prefix).replace(/_+$/g, '').toLowerCase()));
    const relevantByTableRef = tablePrefixes.some((prefix) => {
      const normalizedPrefix = String(prefix).replace(/_+$/g, '').toLowerCase();
      return normalizedPrefix.length > 2 && source.toLowerCase().includes(normalizedPrefix);
    });

    if (!relevantByInvoke && !relevantByName && !relevantByTableRef) {
      continue;
    }

    const usesServiceRole = /\bSUPABASE_SERVICE_ROLE_KEY\b/.test(source);
    const readsAuthHeader = /headers\.get\(\s*['"`]Authorization['"`]\s*\)/i.test(source);
    const hasPresenceOnlyGuard =
      /\bif\s*\(\s*!authHeader\s*\)/.test(source) || /\bif\s*\(\s*!authorization\s*\)/i.test(source);
    const hasStrongAuthSignal =
      /\b(?:auth\.getUser\s*\(|auth\.admin\.getUserById\s*\(|jwtVerify\s*\(|jose\.jwtVerify\s*\(|verifyJwt\s*\(|CRON_SECRET\b|FUNCTION_SECRET\b|EDGE_FUNCTION_SECRET\b|x-api-key|x-cron-secret|timingSafeEqual)\b/i.test(
        source
      );

    if (usesServiceRole && !readsAuthHeader && !hasStrongAuthSignal) {
      addFinding(
        {
          severity: 'critical',
          category: 'edge-function-open-service-role',
          filePath,
          line: 1,
          message: 'Edge Function uses a service-role client without any visible request authentication check.',
          evidence: 'SUPABASE_SERVICE_ROLE_KEY',
          confidence: 'medium',
          fix: 'Require a verified JWT, cron secret, or API secret before creating a service-role Supabase client.',
          scope: 'cross-cutting',
          detection: 'regex',
        }
      );
    } else if (usesServiceRole && readsAuthHeader && hasPresenceOnlyGuard && !hasStrongAuthSignal) {
      addFinding(
        {
          severity: 'high',
          category: 'edge-function-weak-auth',
          filePath,
          line: getLineNumber(source, source.search(/headers\.get\(\s*['"`]Authorization['"`]\s*\)/i)),
          message: 'Edge Function accepts any non-empty Authorization header before using a service-role client.',
          evidence: 'Authorization header presence check without token verification',
          confidence: 'medium',
          fix: 'Verify the bearer token or signed secret explicitly before performing privileged service-role operations.',
          scope: 'cross-cutting',
          detection: 'regex',
        }
      );
    }

    const permissiveCorsRegex = /\b(?:Access-Control-Allow-Origin|origin)\b\s*[:=]\s*['"`]\*['"`]/gi;
    let corsMatch;
    while ((corsMatch = permissiveCorsRegex.exec(source)) !== null) {
      addFinding(
        {
          severity: 'medium',
          category: 'permissive-cors',
          filePath,
          line: getLineNumber(source, corsMatch.index),
          message: 'Wildcard CORS origin detected in Edge Function code.',
          evidence: corsMatch[0],
          confidence: 'high',
          fix: 'Replace wildcard CORS origins with an explicit trusted origin allowlist.',
          scope: 'cross-cutting',
          detection: 'regex',
        }
      );
    }
  }
}

function addPowerSyncParityFindings({ root, feature, strict, addFinding }) {
  const result = auditFeatureParity(root, {
    feature,
    featureDir: '',
    schemaFile: '',
    migrations: ['database/migrations/supabase', 'database/migrations/supabase/migrated'],
    syncRules: 'database/sync-rules/sync-rules.yaml',
    output: '.tmp/feature-migration-sync-audit.json',
    failOn: 'none',
    includeInferred: true,
    strictInferred: strict,
    includeTableDetails: true,
  });

  for (const issue of result.issues || []) {
    if (!issue || !issue.code) continue;
    const tables = Array.isArray(issue.data) ? issue.data : [];
    const evidence = tables.length > 0 ? tables.slice(0, 6).join(', ') : issue.code;

    if (issue.code === 'MIG-FEATURE-001' || issue.code === 'MIG-FEATURE-003') {
      addFinding({
        severity: issue.code === 'MIG-FEATURE-001' ? 'high' : 'medium',
        category: 'powersync-parity-missing-migration',
        filePath: path.join(root, 'database', 'migrations', 'supabase'),
        line: 1,
        message: issue.message,
        evidence,
        confidence: 'high',
        fix: 'Add or document the missing Supabase migration for these feature tables so schema, code, and sync coverage stay aligned.',
        scope: 'cross-cutting',
        detection: 'parity',
      });
    }

    if (issue.code === 'SYNC-FEATURE-001') {
      addFinding({
        severity: 'high',
        category: 'powersync-parity-missing-sync-rule',
        filePath: path.join(root, 'database', 'sync-rules', 'sync-rules.yaml'),
        line: 1,
        message: issue.message,
        evidence,
        confidence: 'high',
        fix: 'Add the missing feature tables to PowerSync sync rules with explicit bucket isolation.',
        scope: 'cross-cutting',
        detection: 'parity',
      });
    }

    if (issue.code === 'MIG-FEATURE-002' || issue.code === 'SYNC-FEATURE-002') {
      addFinding({
        severity: strict ? 'medium' : 'low',
        category: 'powersync-parity-inferred-table',
        filePath: path.join(root, 'features', feature),
        line: 1,
        message: issue.message,
        evidence,
        confidence: 'medium',
        fix: 'Either add the missing schema/migration/sync rule coverage or remove stale feature table references from code.',
        scope: 'cross-cutting',
        detection: 'parity',
      });
    }

    if (issue.code === 'FEATURE-SCHEMA-001') {
      addFinding({
        severity: 'low',
        category: 'powersync-schema-unresolved',
        filePath: path.join(root, 'database', 'schemas'),
        line: 1,
        message: issue.message,
        evidence: issue.data?.expectedLocation || issue.code,
        confidence: 'high',
        fix: 'Add the missing schema file or update the feature-schema alias mapping used by the audit.',
        scope: 'cross-cutting',
        detection: 'parity',
      });
    }
  }
}

function auditFeature({ root, feature, strict, includeTests = false, reportDir = '', changedFiles = [] }) {
  const findings = [];
  let findingCounter = 0;
  const featureId = resolveFeatureId(feature);
  const translationName = resolveTranslationName(feature);
  const tablePrefixes = resolveTablePrefixes(feature);
  const suppressionState = loadSuppressions(root, feature);
  const suppressions = suppressionState.entries;
  const sourceCache = new Map();
  const referencedEdgeFunctions = new Set();
  const storageUsages = [];

  const featureDir = path.join(root, 'features', feature);
  const featureTestsDir = path.join(root, '__tests__', 'features', feature);
  const featureSecurityTest = path.join(root, '__tests__', 'security', 'rls', `rls-${resolveRlsTestName(feature)}.test.ts`);
  const schemaPath = path.join(root, 'database', 'schemas', resolveSchemaFile(feature));
  const syncRulesPath = path.join(root, 'database', 'sync-rules', 'sync-rules.yaml');
  const registryPath = path.join(root, 'auth', 'constants', 'featureRegistry.ts');
  const navigatorPath = path.join(root, 'auth', 'navigation', 'MainNavigator.tsx');
  const enTranslationPath = path.join(root, 'localization', 'translations', 'en', `${translationName}.json`);
  const trTranslationPath = path.join(root, 'localization', 'translations', 'tr', `${translationName}.json`);

  if (!fs.existsSync(featureDir)) {
    throw new Error(`Feature directory does not exist: ${featureDir}`);
  }

  const featureFiles = filterFilesByChangedFiles(root, collectFilesRecursive(featureDir, SOURCE_EXTENSIONS), changedFiles);
  const featureTestFiles = includeTests ? filterFilesByChangedFiles(root, collectFilesRecursive(featureTestsDir, SOURCE_EXTENSIONS), changedFiles) : [];
  const migrationRoots = [
    path.join(root, 'database', 'migrations', 'supabase'),
    path.join(root, 'database', 'migrations', 'supabase', 'migrated'),
  ];
  const migrationFiles = migrationRoots.flatMap((migrationRoot) =>
    collectFilesRecursive(migrationRoot, new Set(['.sql']))
  );
  const tableOwnershipMap = parseTableOwnershipMap(safeReadFile(schemaPath));
  const knownOwnerColumns = collectKnownOwnerColumns(tableOwnershipMap);
  const rlsAllowlist = loadRlsAllowlist(root);
  const resolvedReportDir = path.resolve(root, reportDir || path.join('.security', 'reports'));

  const scannedFilesCount =
    featureFiles.length +
    featureTestFiles.length +
    migrationFiles.length +
    [registryPath, navigatorPath, schemaPath, syncRulesPath].filter((value) => fs.existsSync(value)).length;

  function addFinding(
    {
      severity,
      category,
      filePath,
      line,
      message,
      evidence,
      confidence = 'medium',
      fix,
      scope = 'feature',
      detection = 'regex',
    },
    options = {}
  ) {
    const { ignoreSuppressions = false, ignoreInlineSuppressions = false } = options;
    const relativeFilePath = toRelativePath(root, filePath);
    const findingLine = Number(line || 1);
    const sourceForFile = sourceCache.get(filePath) || safeReadFile(filePath);
    if (sourceForFile && !sourceCache.has(filePath)) {
      sourceCache.set(filePath, sourceForFile);
    }

    if (
      !ignoreSuppressions &&
      shouldSuppressByConfig(
        {
          severity,
          category,
          file: relativeFilePath,
          line: findingLine,
        },
        suppressions
      )
    ) {
      return;
    }

    if (!ignoreInlineSuppressions && shouldSuppressByInlineAnnotation(sourceForFile, findingLine, category)) {
      return;
    }

    findingCounter += 1;
    findings.push({
      id: findingCounter,
      severity,
      category,
      file: relativeFilePath,
      line: findingLine,
      message,
      evidence: evidence ? formatEvidence(evidence) : '',
      confidence,
      scope,
      detection,
      remediation: fix || getDefaultFix(category),
    });
  }

  for (const governanceFinding of suppressionState.governanceFindings) {
    addFinding(governanceFinding, {
      ignoreSuppressions: true,
      ignoreInlineSuppressions: true,
    });
  }

  function scanRegex(source, filePath, regex, onMatch) {
    let match;
    while ((match = regex.exec(source)) !== null) {
      onMatch(match);
      if (match.index === regex.lastIndex) {
        regex.lastIndex += 1;
      }
    }
  }

  function runStrictSqlPlaceholderChecks(source, filePath) {
    const sqlCallRegex =
      /(?:execute|get|getAll|getOptional|watch)\s*\(\s*(`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")\s*,\s*(\[[\s\S]{0,1200}?\])\s*\)/g;
    let callMatch;

    while ((callMatch = sqlCallRegex.exec(source)) !== null) {
      const sqlLiteral = callMatch[1] || '';
      const paramsLiteral = callMatch[2] || '';
      const sql = sqlLiteral.slice(1, -1);

      // Dynamic template SQL (e.g. `${updates.join(', ')}`) cannot be resolved
      // reliably by static placeholder counting; this is covered separately by
      // `sql-interpolation` findings and parity tests.
      if (sqlLiteral.startsWith('`') && sqlLiteral.includes('${')) continue;

      if (!isLikelySqlQuery(sql)) continue;

      const placeholders = (sql.match(/\?/g) || []).length;
      const paramCount = countTopLevelArrayItems(paramsLiteral);
      if (paramCount === null) continue;
      if (placeholders === paramCount) continue;

      const delta = Math.abs(placeholders - paramCount);
      addFinding({
        severity: delta > 1 ? 'high' : 'medium',
        category: 'sql-placeholder-mismatch',
        filePath,
        line: getLineNumber(source, callMatch.index),
        message: `SQL placeholder count (${placeholders}) does not match bound params (${paramCount}).`,
        evidence: sqlLiteral,
        confidence: 'medium',
      });
    }
  }

  for (const filePath of [...featureFiles, ...featureTestFiles]) {
    const source = safeReadFile(filePath);
    if (!source) continue;
    sourceCache.set(filePath, source);

    for (const invokedFunction of collectInvokedEdgeFunctions(source)) {
      referencedEdgeFunctions.add(invokedFunction.functionName);
    }
    for (const storageUsage of collectStorageUsages(source)) {
      storageUsages.push({
        ...storageUsage,
        filePath,
      });
    }

    scanRegex(source, filePath, /\b(?:eval|Function)\s*\(/g, (match) => {
      addFinding({
        severity: 'high',
        category: 'dangerous-api',
        filePath,
        line: getLineNumber(source, match.index),
        message: 'Dynamic code execution primitive detected.',
        evidence: match[0],
        confidence: 'high',
      });
    });

    scanRegex(source, filePath, /\bchild_process\.(?:exec|execSync|spawn|spawnSync)\s*\(/g, (match) => {
      addFinding({
        severity: 'high',
        category: 'dangerous-api',
        filePath,
        line: getLineNumber(source, match.index),
        message: 'Process execution API detected in feature scope.',
        evidence: match[0],
        confidence: 'high',
      });
    });

    scanRegex(
      source,
      filePath,
      /\b(?:SUPABASE_SERVICE_ROLE_KEY|SERVICE_ROLE_KEY)\b\s*[:=]\s*['"`][^'"`\n]+['"`]/gi,
      (match) => {
        addFinding({
          severity: 'critical',
          category: 'hardcoded-secret',
          filePath,
          line: getLineNumber(source, match.index),
          message: 'Privileged service-role secret appears hardcoded.',
          evidence: match[0],
          confidence: 'high',
        });
      }
    );

    scanRegex(
      source,
      filePath,
      /\b(?:api[_-]?key|secret|token|password)\b\s*[:=]\s*['"`][^'"`\n]{20,}['"`]/gi,
      (match) => {
        if (/example|dummy|sample|test/i.test(match[0])) return;
        addFinding({
          severity: 'high',
          category: 'hardcoded-secret',
          filePath,
          line: getLineNumber(source, match.index),
          message: 'Potential hardcoded credential/token literal.',
          evidence: match[0],
          confidence: 'medium',
        });
      }
    );

    scanRegex(source, filePath, /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, (match) => {
      addFinding({
        severity: 'critical',
        category: 'hardcoded-secret',
        filePath,
        line: getLineNumber(source, match.index),
        message: 'JWT-like token literal detected.',
        evidence: match[0],
        confidence: 'high',
      });
    });

    scanRegex(
      source,
      filePath,
      /AsyncStorage\.(?:setItem|getItem|mergeItem|multiSet|multiGet|removeItem)\s*\(\s*['"`]([^'"`]+)['"`]/g,
      (match) => {
        const key = match[1] || '';
        if (!/(token|session|auth|password|secret|jwt)/i.test(key)) return;
        addFinding({
          severity: 'high',
          category: 'asyncstorage-sensitive',
          filePath,
          line: getLineNumber(source, match.index),
          message: `Sensitive key "${key}" used with AsyncStorage.`,
          evidence: match[0],
          confidence: 'high',
        });
      }
    );

    scanRegex(
      source,
      filePath,
      /console\.(?:log|debug|info|warn|error)\s*\(([\s\S]{0,220}?)\)/g,
      (match) => {
        const payload = match[1] || '';
        if (!/(token|password|secret|authorization|cookie|jwt|api[_-]?key|service_role|access_token|refresh_token)/i.test(payload)) return;
        addFinding({
          severity: 'medium',
          category: 'sensitive-logging',
          filePath,
          line: getLineNumber(source, match.index),
          message: 'Potential sensitive value logging detected.',
          evidence: match[0],
          confidence: 'medium',
        });
      }
    );

    scanRegex(source, filePath, /(['"`])\s*(javascript:|data:text\/html|file:\/\/)[^'"`\r\n]*\1/gi, (match) => {
      const line = getLineNumber(source, match.index);
      if (/^\s*(?:\/\/|\/\*|\*|\*\/)/.test((source.split(/\r?\n/)[line - 1] || ''))) return;
      addFinding({
        severity: 'high',
        category: 'unsafe-url-scheme',
        filePath,
        line,
        message: 'Unsafe URL scheme literal detected.',
        evidence: match[2],
        confidence: 'high',
      });
    });

    scanRegex(source, filePath, /dangerouslySetInnerHTML/g, (match) => {
      addFinding({
        severity: 'high',
        category: 'unsafe-html-render',
        filePath,
        line: getLineNumber(source, match.index),
        message: 'Raw HTML rendering API detected; verify sanitization.',
        evidence: match[0],
        confidence: 'medium',
      });
    });

    scanRegex(source, filePath, /(['"`])http:\/\/([^'"`\s]+)\1/gi, (match) => {
      const host = String(match[2] || '').toLowerCase();
      if (/^(localhost|127\.0\.0\.1|10\.0\.2\.2)(?::|\/|$)/.test(host)) return;
      addFinding({
        severity: 'medium',
        category: 'insecure-transport',
        filePath,
        line: getLineNumber(source, match.index),
        message: 'Plain HTTP endpoint detected in source.',
        evidence: match[0],
        confidence: 'high',
      });
    });

    scanRegex(source, filePath, /\brejectUnauthorized\s*:\s*false\b/g, (match) => {
      addFinding({
        severity: 'high',
        category: 'tls-verification-bypass',
        filePath,
        line: getLineNumber(source, match.index),
        message: 'TLS certificate verification is disabled.',
        evidence: match[0],
        confidence: 'high',
      });
    });

    scanRegex(source, filePath, /\b(?:jwt|jsonwebtoken)\.decode\s*\(/gi, (match) => {
      addFinding({
        severity: 'medium',
        category: 'jwt-unsafe-usage',
        filePath,
        line: getLineNumber(source, match.index),
        message: 'JWT decode call detected; ensure signature and claim checks are enforced.',
        evidence: match[0],
        confidence: 'medium',
      });
    });

    scanRegex(
      source,
      filePath,
      /\bcreateHash\s*\(\s*['"`](?:md5|sha1)['"`]\s*\)|\bCryptoJS\.(?:MD5|SHA1)\s*\(|\bcreateCipheriv\s*\(\s*['"`][^'"`]*ecb[^'"`]*['"`]\s*,/gi,
      (match) => {
        addFinding({
          severity: 'high',
          category: 'weak-crypto',
          filePath,
          line: getLineNumber(source, match.index),
          message: 'Weak cryptography primitive or mode detected.',
          evidence: match[0],
          confidence: 'high',
        });
      }
    );

    scanRegex(source, filePath, /\bLinking\.openURL\s*\(([^)]{1,220})\)/g, (match) => {
      const arg = String(match[1] || '').trim();
      if (!arg || /^['"`]/.test(arg)) return;
      const contextStart = Math.max(0, match.index - 260);
      const contextEnd = Math.min(source.length, match.index + 260);
      const context = source.slice(contextStart, contextEnd);
      if (/\b(?:sanitize|validate|allowlist|allowedDomains?|isSafeUrl|new\s+URL)\b/i.test(context)) return;

      addFinding({
        severity: 'medium',
        category: 'unsafe-url-validation',
        filePath,
        line: getLineNumber(source, match.index),
        message: 'Dynamic URL opened without nearby validation/allowlist signal.',
        evidence: match[0],
        confidence: 'low',
      });
    });

    scanRegex(source, filePath, /\boriginWhitelist\s*=\s*\{\s*\[\s*['"`]\*['"`]\s*\]\s*\}/g, (match) => {
      addFinding({
        severity: 'high',
        category: 'webview-origin-wildcard',
        filePath,
        line: getLineNumber(source, match.index),
        message: 'WebView allows all origins via wildcard originWhitelist.',
        evidence: match[0],
        confidence: 'high',
      });
    });

    scanRegex(
      source,
      filePath,
      /\bmixedContentMode\s*=\s*(?:\{\s*['"`](?:always|compatibility)['"`]\s*\}|['"`](?:always|compatibility)['"`])/gi,
      (match) => {
        addFinding({
          severity: 'medium',
          category: 'webview-mixed-content',
          filePath,
          line: getLineNumber(source, match.index),
          message: 'WebView mixed-content mode is enabled.',
          evidence: match[0],
          confidence: 'medium',
        });
      }
    );

    scanRegex(source, filePath, /Math\.random\(\)/g, (match) => {
      const line = getLineNumber(source, match.index);
      const lineText = source.split(/\r?\n/)[line - 1] || '';
      if (!/(token|secret|otp|password|nonce|csrf|invite|reset)/i.test(lineText)) return;
      addFinding({
        severity: 'medium',
        category: 'dangerous-api',
        filePath,
        line,
        message: 'Weak randomness used in security-sensitive context.',
        evidence: lineText,
        confidence: 'medium',
      });
    });

    for (const literalMatch of collectSqlLiteralMatches(source)) {
      const literal = literalMatch.literal;
      const sql = literal.slice(1, -1);
      if (!isLikelySqlQuery(sql)) continue;
      if (!isSqlLiteralContext(source, literalMatch.index)) continue;

      const line = getLineNumber(source, literalMatch.index);
      const tableMatch = sql.match(/\b(?:FROM|INTO|UPDATE)\s+([a-zA-Z0-9_]+)/i);
      const tableName = tableMatch ? tableMatch[1].toLowerCase() : '';
      const isNoOpQuery = isNoOpSqlQuery(sql);

      if (literalMatch.quote === '`') {
        const interpolationExpressions = [...literal.matchAll(/\$\{([^}]+)\}/g)].map((item) => item[1] || '');
        if (interpolationExpressions.length > 0) {
          const interpolationRisk = classifyInterpolationRisk(interpolationExpressions, source);
          if (!interpolationRisk) continue;
          addFinding({
            severity: interpolationRisk.severity,
            category: 'sql-interpolation',
            filePath,
            line,
            message: interpolationRisk.message,
            evidence: literal,
            confidence: interpolationRisk.confidence,
          });
        }
      }

      if (isNoOpQuery || !tableName || !matchesFeatureTable(tableName, tablePrefixes)) continue;

      const tableOwnershipForSql = tableOwnershipMap.get(tableName) || {
        ownerColumns: [],
        hasOwnerColumn: false,
        primaryOwnerColumn: '',
      };

      if (/^\s*INSERT\b/i.test(sql) && !sqlMentionsOwnerColumn(sql, tableOwnershipForSql.ownerColumns)) {
        const tableOwnership = tableOwnershipForSql;
        const hasOwnerColumn = tableOwnership.hasOwnerColumn;
        const ownerColumns = tableOwnership.ownerColumns;
        const primaryOwnerColumn = tableOwnership.primaryOwnerColumn || 'user_id';
        addFinding({
          severity: hasOwnerColumn ? 'high' : 'medium',
          category: 'missing-user-scope',
          filePath,
          line,
          message: hasOwnerColumn
            ? `Feature INSERT into "${tableName}" does not include ownership column "${primaryOwnerColumn}".`
            : `Feature INSERT into "${tableName}" has no direct ownership column; verify parent ownership constraints.`,
          evidence: literal,
          confidence: hasOwnerColumn ? 'medium' : 'low',
        });
      }

      if (/^\s*UPDATE\b/i.test(sql) || /^\s*DELETE\b/i.test(sql)) {
        const tableOwnership = tableOwnershipForSql;
        const ownerColumns = tableOwnership.ownerColumns;
        const hasOwnerColumn = tableOwnership.hasOwnerColumn;
        const primaryOwnerColumn = tableOwnership.primaryOwnerColumn || 'user_id';
        if (!hasTenantScopePredicate(sql, ownerColumns)) {
          const hasParentConstraint = hasParentOwnershipConstraint(sql, ownerColumns);
          if (!hasOwnerColumn && hasParentConstraint) {
            continue;
          }
          addFinding({
            severity: hasOwnerColumn ? 'high' : 'medium',
            category: 'missing-user-scope',
            filePath,
            line,
            message: hasOwnerColumn
              ? `Mutable query on "${tableName}" lacks explicit tenant scope on "${primaryOwnerColumn}".`
              : `Mutable query on "${tableName}" has no direct ownership predicate; verify ownership via parent constraints.`,
            evidence: literal,
            confidence: hasOwnerColumn ? 'medium' : 'low',
          });
        }
      } else if (/^\s*SELECT\b/i.test(sql)) {
        const tableOwnership = tableOwnershipForSql;
        const ownerColumns = tableOwnership.ownerColumns;
        const hasOwnerColumn = tableOwnership.hasOwnerColumn;
        const primaryOwnerColumn = tableOwnership.primaryOwnerColumn || 'user_id';
        if (!hasTenantScopePredicate(sql, ownerColumns)) {
          const hasParentConstraint = hasParentOwnershipConstraint(sql, ownerColumns);
          if (!hasOwnerColumn && hasParentConstraint) {
            continue;
          }
          addFinding({
            severity: 'medium',
            category: 'missing-user-scope',
            filePath,
            line,
            message: hasOwnerColumn
              ? `Read query on "${tableName}" has no explicit tenant scope on "${primaryOwnerColumn}".`
              : `Read query on "${tableName}" has no direct ownership predicate; verify parent ownership constraints.`,
            evidence: literal,
            confidence: 'low',
          });
        }
      }
    }

    scanRegex(source, filePath, /(['"`])\s*(?:SELECT|INSERT|UPDATE|DELETE)[\s\S]{0,260}?\1\s*\+\s*[A-Za-z_$({]/gi, (match) => {
      if (!isSqlLiteralContext(source, match.index)) return;
      if (!isLikelySqlQuery(match[0])) return;
        addFinding({
          severity: 'high',
          category: 'sql-concatenation',
          filePath,
          line: getLineNumber(source, match.index),
          message: 'SQL string concatenation detected.',
          evidence: match[0],
          confidence: 'high',
        });
      });

    if (strict) {
      runStrictSqlPlaceholderChecks(source, filePath);
    }

    const astFindings = getAstSecurityFindings({
      filePath,
      sourceText: source,
      tablePrefixes,
    });
    for (const astFinding of astFindings) {
      addFinding({
        severity: astFinding.severity || 'medium',
        category: astFinding.category || 'dangerous-api',
        filePath,
        line: astFinding.line || 1,
        message: astFinding.message || 'AST security finding.',
        evidence: astFinding.evidence || '',
        confidence: astFinding.confidence || 'medium',
        detection: 'ast',
      });
    }
  }

  const androidManifestPath = path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
  if (fs.existsSync(androidManifestPath)) {
    const manifestSource = safeReadFile(androidManifestPath);
    const hasAllowBackup = /android:allowBackup\s*=\s*"true"/i.test(manifestSource);
    const hasScopedBackupRules =
      /android:fullBackupContent\s*=\s*"@xml\/secure_store_backup_rules"/i.test(manifestSource) &&
      /android:dataExtractionRules\s*=\s*"@xml\/secure_store_data_extraction_rules"/i.test(manifestSource);
    if (hasAllowBackup && !hasScopedBackupRules) {
      addFinding(
        {
          severity: 'medium',
          category: 'android-allow-backup',
          filePath: androidManifestPath,
          line: getLineNumber(manifestSource, manifestSource.search(/android:allowBackup\s*=\s*"true"/i)),
          message: 'Android manifest allows backups; verify locally stored feature data cannot be restored onto untrusted devices.',
          evidence: 'android:allowBackup="true"',
          confidence: 'medium',
          scope: 'app',
          detection: 'config',
        },
        {
          ignoreSuppressions: true,
        }
      );
    }
  }

  const appJsonPath = path.join(root, 'app.json');
  const appJson = safeReadJson(appJsonPath);
  if (appJson?.expo?.ios?.infoPlist?.NSAppTransportSecurity?.NSAllowsArbitraryLoads === true) {
    addFinding(
      {
        severity: 'high',
        category: 'ios-arbitrary-loads',
        filePath: appJsonPath,
        line: 1,
        message: 'iOS ATS arbitrary loads are enabled in app.json.',
        evidence: 'expo.ios.infoPlist.NSAppTransportSecurity.NSAllowsArbitraryLoads=true',
        confidence: 'high',
        scope: 'app',
        detection: 'config',
      },
      {
        ignoreSuppressions: true,
      }
    );
  }

  runEdgeFunctionChecks({
    root,
    feature,
    tablePrefixes,
    referencedFunctions: referencedEdgeFunctions,
    addFinding,
  });

  addPowerSyncParityFindings({
    root,
    feature,
    strict,
    addFinding,
  });

  for (const migrationFile of migrationFiles) {
    const source = safeReadFile(migrationFile);
    if (!source) continue;
    sourceCache.set(migrationFile, source);

    const createTableRegex = /create\s+table(?:\s+if\s+not\s+exists)?\s+(?:public\.)?("?)([a-z0-9_]+)\1/gi;
    let tableMatch;
    while ((tableMatch = createTableRegex.exec(source)) !== null) {
      const tableName = tableMatch[2].toLowerCase();
      if (!matchesFeatureTable(tableName, tablePrefixes)) continue;

      const rlsRegex = new RegExp(
        `alter\\s+table\\s+(?:if\\s+exists\\s+)?(?:public\\.)?${escapeRegExp(tableName)}\\s+enable\\s+row\\s+level\\s+security`,
        'i'
      );
      const policyRegex = new RegExp(
        `create\\s+policy[\\s\\S]{0,300}?on\\s+(?:public\\.)?${escapeRegExp(tableName)}`,
        'i'
      );
      const anonWriteRegex = new RegExp(
        `grant\\s+(?:all|insert|update|delete)[^;]*\\bon\\s+(?:table\\s+)?(?:public\\.)?${escapeRegExp(tableName)}[^;]*\\bto\\s+anon`,
        'i'
      );
      const permissivePolicyRegex = new RegExp(
        `create\\s+policy[\\s\\S]{0,600}?on\\s+(?:public\\.)?${escapeRegExp(tableName)}[\\s\\S]{0,600}?(?:using\\s*\\(\\s*true\\s*\\)|with\\s+check\\s*\\(\\s*true\\s*\\))`,
        'i'
      );

      if (!rlsRegex.test(source)) {
        addFinding({
          severity: 'high',
          category: 'missing-rls',
          filePath: migrationFile,
          line: getLineNumber(source, tableMatch.index),
          message: `Table "${tableName}" is created without explicit RLS enablement in migration.`,
          evidence: tableMatch[0],
          confidence: 'medium',
          scope: 'cross-cutting',
          detection: 'sql',
        });
      }

      if (!policyRegex.test(source)) {
        addFinding({
          severity: 'medium',
          category: 'missing-policy',
          filePath: migrationFile,
          line: getLineNumber(source, tableMatch.index),
          message: `Table "${tableName}" has no policy definition in same migration file.`,
          evidence: tableMatch[0],
          confidence: 'low',
          scope: 'cross-cutting',
          detection: 'sql',
        });
      }

      if (anonWriteRegex.test(source)) {
        addFinding({
          severity: 'high',
          category: 'anon-write-grant',
          filePath: migrationFile,
          line: getLineNumber(source, tableMatch.index),
          message: `Table "${tableName}" appears to grant write permissions to anon role.`,
          evidence: tableMatch[0],
          confidence: 'medium',
          scope: 'cross-cutting',
          detection: 'sql',
        });
      }

      const permissivePolicyMatch = permissivePolicyRegex.exec(source);
      if (permissivePolicyMatch && !rlsAllowlist.permissivePolicyTablesAllowed.has(tableName)) {
        addFinding({
          severity: 'high',
          category: 'permissive-policy',
          filePath: migrationFile,
          line: getLineNumber(source, permissivePolicyMatch.index),
          message: `Policy on "${tableName}" contains permissive TRUE predicate.`,
          evidence: permissivePolicyMatch[0],
          confidence: 'medium',
          scope: 'cross-cutting',
          detection: 'sql',
        });
      }

      if (strict) {
        const definerFunctionRegex = new RegExp(
          `create\\s+(?:or\\s+replace\\s+)?function[\\s\\S]{0,2000}?security\\s+definer[\\s\\S]{0,1600}?${escapeRegExp(tableName)}`,
          'i'
        );
        const definerMatch = definerFunctionRegex.exec(source);
        if (definerMatch) {
          addFinding({
            severity: 'high',
            category: 'security-definer-function',
            filePath: migrationFile,
            line: getLineNumber(source, definerMatch.index),
            message: `SECURITY DEFINER function appears to touch feature table "${tableName}".`,
            evidence: definerMatch[0],
            confidence: 'low',
            scope: 'cross-cutting',
            detection: 'sql',
          });
        }
      }
    }
  }

  const storageBucketCache = new Map();
  for (const usage of storageUsages) {
    const bucketLabel = usage.bucketName || usage.bucketExpression || 'dynamic bucket expression';

    if (usage.method === 'getPublicUrl') {
      addFinding({
        severity: 'medium',
        category: 'supabase-storage-public-url',
        filePath: usage.filePath,
        line: usage.line,
        message: `Supabase Storage public URL generation detected for bucket "${bucketLabel}".`,
        evidence: usage.evidence,
        confidence: usage.bucketName ? 'medium' : 'low',
      });
    }

    if (/^createSignedUrls?$/i.test(usage.method)) {
      const ttlSeconds = Number(usage.expiresInSeconds || 0);
      if (Number.isFinite(ttlSeconds) && ttlSeconds > 3600) {
        addFinding({
          severity: ttlSeconds > 86400 ? 'medium' : 'low',
          category: 'supabase-storage-long-lived-signed-url',
          filePath: usage.filePath,
          line: usage.line,
          message: `Signed storage URL lifetime is ${ttlSeconds} seconds for bucket "${bucketLabel}".`,
          evidence: usage.evidence,
          confidence: 'medium',
        });
      }
    }

    if (!usage.bucketName) {
      continue;
    }

    if (!storageBucketCache.has(usage.bucketName)) {
      storageBucketCache.set(usage.bucketName, analyzeStorageBucketSecurity(usage.bucketName, migrationFiles, sourceCache));
    }
    const bucketSecurity = storageBucketCache.get(usage.bucketName);

    if (bucketSecurity.isPublicBucket) {
      addFinding({
        severity: 'medium',
        category: 'supabase-storage-public-bucket',
        filePath: bucketSecurity.bucketFilePath || usage.filePath,
        line: bucketSecurity.bucketLine || usage.line,
        message: `Storage bucket "${usage.bucketName}" is configured as public in migrations.`,
        evidence: usage.bucketName,
        confidence: 'medium',
        scope: 'cross-cutting',
        detection: 'sql',
      });
    }

    if (!bucketSecurity.hasPolicy && !bucketSecurity.isPublicBucket) {
      addFinding({
        severity: bucketSecurity.isDefined ? 'medium' : 'low',
        category: 'supabase-storage-missing-policy',
        filePath: usage.filePath,
        line: usage.line,
        message: bucketSecurity.isDefined
          ? `Storage bucket "${usage.bucketName}" lacks a matching storage.objects policy in migrations.`
          : `Storage bucket "${usage.bucketName}" is used in feature code but no matching bucket definition was found in migrations.`,
        evidence: usage.evidence,
        confidence: bucketSecurity.isDefined ? 'medium' : 'low',
        scope: bucketSecurity.isDefined ? 'cross-cutting' : 'feature',
        detection: bucketSecurity.isDefined ? 'sql' : 'regex',
      });
    }
  }

  if (fs.existsSync(syncRulesPath)) {
    const syncRulesSource = safeReadFile(syncRulesPath);
    sourceCache.set(syncRulesPath, syncRulesSource);
    const lines = syncRulesSource.split(/\r?\n/);
    let currentBucket = '';

    for (let lineNumber = 0; lineNumber < lines.length; lineNumber += 1) {
      const line = lines[lineNumber];
      const trimmed = line.trim();

      if (trimmed.startsWith('global_data:')) currentBucket = 'global_data';
      if (trimmed.startsWith('user_data:')) currentBucket = 'user_data';

      const selectMatch = trimmed.match(/^-+\s*SELECT\s+\*\s+FROM\s+([a-z0-9_]+)(.*)$/i);
      if (!selectMatch) continue;

      const tableName = selectMatch[1].toLowerCase();
      const whereTail = selectMatch[2] || '';
      if (!matchesFeatureTable(tableName, tablePrefixes)) continue;

      if (
        currentBucket === 'user_data' &&
        !/bucket\.user_id/i.test(whereTail) &&
        !/user_id\s+IS\s+NULL/i.test(whereTail) &&
        !/auth\.uid\(\)/i.test(whereTail)
      ) {
        addFinding({
          severity: 'high',
          category: 'sync-user-scope',
          filePath: syncRulesPath,
          line: lineNumber + 1,
          message: `User bucket sync query for "${tableName}" lacks explicit tenant scope.`,
          evidence: line,
          confidence: 'high',
          scope: 'cross-cutting',
          detection: 'contract',
        });
      }

      if (
        strict &&
        currentBucket === 'user_data' &&
        /\bor\b/i.test(whereTail)
      ) {
        const branches = splitOrBranches(whereTail);
        const unsafeBranch = branches.some(
          (branch) => !/bucket\.user_id|auth\.uid\(\)|user_id\s+IS\s+NULL/i.test(branch)
        );
        if (!unsafeBranch) {
          continue;
        }
        addFinding({
          severity: 'medium',
          category: 'sync-user-scope-or',
          filePath: syncRulesPath,
          line: lineNumber + 1,
          message: `User bucket sync query for "${tableName}" contains OR-branch; verify tenant scope cannot be bypassed.`,
          evidence: line,
          confidence: 'low',
          scope: 'cross-cutting',
          detection: 'contract',
        });
      }
    }
  }

  if (fs.existsSync(registryPath)) {
    const registrySource = safeReadFile(registryPath);
    sourceCache.set(registryPath, registrySource);
    const registryEntry = findFeatureRegistryEntry(registrySource, featureId);

    if (!registryEntry) {
      addFinding({
        severity: 'medium',
        category: 'route-contract',
        filePath: registryPath,
        line: 1,
        message: `Feature "${featureId}" not found in feature registry.`,
        evidence: `id: "${featureId}"`,
        confidence: 'high',
        scope: 'cross-cutting',
        detection: 'contract',
      });
    } else {
      const block = registryEntry.block;
      const routeName = extractObjectStringProperty(block, 'route');
      const summaryQuery = extractObjectStringProperty(block, 'summaryQuery');

      if (summaryQuery) {
        const hasRegistryScope =
          hasTenantScopePredicate(summaryQuery, knownOwnerColumns) ||
          hasParentOwnershipConstraint(summaryQuery, knownOwnerColumns);
        if (!hasRegistryScope) {
          addFinding({
            severity: 'high',
            category: 'registry-summary-scope',
            filePath: registryPath,
            line: getLineNumber(registrySource, registryEntry.index || 0),
            message: `Feature registry summary query for "${featureId}" has no user scope placeholder.`,
            evidence: summaryQuery,
            confidence: 'high',
            scope: 'cross-cutting',
            detection: 'contract',
          });
        }
      }

      if (routeName && fs.existsSync(navigatorPath)) {
        const navigatorSource = safeReadFile(navigatorPath);
        if (!hasNavigatorRouteRegistration(navigatorSource, routeName)) {
          addFinding({
            severity: 'high',
            category: 'route-contract',
            filePath: navigatorPath,
            line: 1,
            message: `Registry route "${routeName}" is not registered in MainNavigator.`,
            evidence: routeName,
            confidence: 'high',
            scope: 'cross-cutting',
            detection: 'contract',
          });
        }
      }
    }
  }

  if (!fs.existsSync(schemaPath)) {
    addFinding({
      severity: 'medium',
      category: 'missing-schema',
      filePath: path.join(root, 'database', 'schemas'),
      line: 1,
      message: `Schema file missing for feature "${feature}".`,
      evidence: toRelativePath(root, schemaPath),
      confidence: 'high',
      scope: 'cross-cutting',
      detection: 'contract',
    });
  }

  if (!fs.existsSync(syncRulesPath)) {
    addFinding({
      severity: 'critical',
      category: 'missing-sync-rules',
      filePath: path.join(root, 'database', 'sync-rules'),
      line: 1,
      message: 'PowerSync sync rules file is missing.',
      evidence: toRelativePath(root, syncRulesPath),
      confidence: 'high',
      scope: 'cross-cutting',
      detection: 'contract',
    });
  }

  if (!fs.existsSync(featureSecurityTest)) {
    addFinding({
      severity: 'low',
      category: 'missing-rls-test',
      filePath: path.join(root, '__tests__', 'security', 'rls'),
      line: 1,
      message: `No feature-specific RLS regression test found at rls-${feature}.test.ts.`,
      evidence: toRelativePath(root, featureSecurityTest),
      confidence: 'medium',
      scope: 'cross-cutting',
      detection: 'contract',
    });
  }

  if (!fs.existsSync(enTranslationPath) || !fs.existsSync(trTranslationPath)) {
    addFinding({
      severity: 'low',
      category: 'route-contract',
      filePath: path.join(root, 'localization', 'translations'),
      line: 1,
      message: `Missing translation file for feature "${translationName}" in EN or TR locale.`,
      evidence: `${toRelativePath(root, enTranslationPath)} | ${toRelativePath(root, trTranslationPath)}`,
      confidence: 'low',
      fix: 'Add missing locale files to prevent fallback/key leakage in user-facing error handling paths.',
      scope: 'cross-cutting',
      detection: 'contract',
    });
  }

  const dedupMap = new Map();
  for (const finding of findings) {
    const dedupKey = `${finding.severity}|${finding.category}|${finding.file}|${finding.line}|${finding.message}`;
    if (!dedupMap.has(dedupKey)) {
      dedupMap.set(dedupKey, finding);
    }
  }
  const uniqueFindings = [...dedupMap.values()];
  uniqueFindings.sort((left, right) => {
    const severityDelta = (SEVERITY_ORDER[right.severity] || 0) - (SEVERITY_ORDER[left.severity] || 0);
    if (severityDelta !== 0) return severityDelta;
    const fileDelta = left.file.localeCompare(right.file);
    if (fileDelta !== 0) return fileDelta;
    return left.line - right.line;
  });

  const summary = {
    critical: uniqueFindings.filter((item) => item.severity === 'critical').length,
    high: uniqueFindings.filter((item) => item.severity === 'high').length,
    medium: uniqueFindings.filter((item) => item.severity === 'medium').length,
    low: uniqueFindings.filter((item) => item.severity === 'low').length,
    info: uniqueFindings.filter((item) => item.severity === 'info').length,
    total: uniqueFindings.length,
  };
  const categorySummary = summarizeByCategory(uniqueFindings);
  const riskScore = calculateRiskScore(summary);
  const riskBand = riskBandFromScore(riskScore);
  const manualReviewQueue = buildManualReviewQueue(uniqueFindings);

  fs.mkdirSync(resolvedReportDir, { recursive: true });
  const markdownReportPath = path.join(resolvedReportDir, `${feature}-security-report.md`);
  const jsonReportPath = path.join(resolvedReportDir, `${feature}-security-report.json`);
  const sarifReportPath = path.join(resolvedReportDir, `${feature}-security-report.sarif`);

  const generatedAt = new Date().toISOString();
  const markdownLines = [];
  markdownLines.push(`# Feature Security Audit Report: ${feature}`);
  markdownLines.push('');
  markdownLines.push(`- Generated: ${generatedAt}`);
  markdownLines.push(`- Feature path: ${toRelativePath(root, featureDir)}`);
  markdownLines.push(`- Files scanned: ${scannedFilesCount}`);
  markdownLines.push(`- Feature test files scanned: ${featureTestFiles.length} (${includeTests ? 'enabled' : 'disabled'})`);
  if (changedFiles.length > 0) markdownLines.push(`- Changed-files filter: ${changedFiles.join(', ')}`);
  markdownLines.push(`- Findings: ${summary.total}`);
  markdownLines.push(`- Risk score: ${riskScore}/100 (${riskBand})`);
  markdownLines.push(`- Manual review queue: ${manualReviewQueue.length}`);
  markdownLines.push(`- Report directory: ${toRelativePath(root, resolvedReportDir)}`);
  markdownLines.push('');
  markdownLines.push('## Severity Summary');
  markdownLines.push('');
  markdownLines.push('| Severity | Count |');
  markdownLines.push('|---|---:|');
  markdownLines.push(`| Critical | ${summary.critical} |`);
  markdownLines.push(`| High | ${summary.high} |`);
  markdownLines.push(`| Medium | ${summary.medium} |`);
  markdownLines.push(`| Low | ${summary.low} |`);
  markdownLines.push(`| Info | ${summary.info} |`);

  if (categorySummary.length > 0) {
    markdownLines.push('');
    markdownLines.push('## Top Categories');
    markdownLines.push('');
    markdownLines.push('| Category | Total | Critical | High | Medium | Low | Info |');
    markdownLines.push('|---|---:|---:|---:|---:|---:|---:|');
    for (const entry of categorySummary.slice(0, 15)) {
      markdownLines.push(
        `| ${entry.category} | ${entry.total} | ${entry.critical} | ${entry.high} | ${entry.medium} | ${entry.low} | ${entry.info} |`
      );
    }
  }

  const severitiesInOrder = ['critical', 'high', 'medium', 'low', 'info'];
  for (const severity of severitiesInOrder) {
    const scopedFindings = uniqueFindings.filter((item) => item.severity === severity);
    if (scopedFindings.length === 0) continue;
    markdownLines.push('');
    markdownLines.push(`## ${severity[0].toUpperCase()}${severity.slice(1)} Findings (${scopedFindings.length})`);
    markdownLines.push('');
    for (const finding of scopedFindings) {
      markdownLines.push(`- [${finding.category}] ${finding.message}`);
      markdownLines.push(`  - File: ${finding.file}:${finding.line}`);
      markdownLines.push(`  - Confidence: ${finding.confidence}`);
      markdownLines.push(`  - Scope: ${finding.scope}`);
      markdownLines.push(`  - Detection: ${finding.detection}`);
      if (finding.evidence) markdownLines.push(`  - Evidence: \`${finding.evidence}\``);
      markdownLines.push(`  - Remediation: ${finding.remediation}`);
    }
  }

  if (manualReviewQueue.length > 0) {
    markdownLines.push('');
    markdownLines.push(`## Manual Review Queue (${manualReviewQueue.length})`);
    markdownLines.push('');
    for (const finding of manualReviewQueue.slice(0, 20)) {
      markdownLines.push(`- [${finding.severity}] [${finding.category}] ${finding.message}`);
      markdownLines.push(`  - File: ${finding.file}:${finding.line}`);
      markdownLines.push(`  - Scope: ${finding.scope}`);
      markdownLines.push(`  - Detection: ${finding.detection}`);
      markdownLines.push(`  - Why manual review: ${finding.reviewReason}`);
    }
    if (manualReviewQueue.length > 20) {
      markdownLines.push(`- ... ${manualReviewQueue.length - 20} more manual-review items in the JSON report.`);
    }
  }

  if (uniqueFindings.length === 0) {
    markdownLines.push('');
    markdownLines.push('## Result');
    markdownLines.push('');
    markdownLines.push('- No deterministic findings from this pass.');
    markdownLines.push('- Run manual checklist from `.agents/skills/feature-security-audit/references/checklist.md` for deeper validation.');
  }

  const jsonPayload = {
    feature,
    generatedAt,
    reportVersion: REPORT_VERSION,
    suiteContractVersion: SUITE_CONTRACT_VERSION,
    skillId: 'feature-security-audit',
    reportDir: toRelativePath(root, resolvedReportDir),
    includeTests,
    changedFiles,
    scannedFilesCount,
    scannedFeatureTestFilesCount: featureTestFiles.length,
    summary,
    categorySummary,
    risk: {
      score: riskScore,
      band: riskBand,
    },
    manualReviewQueue,
    strictMode: strict,
    artifactPaths: {
      json: toRelativePath(root, jsonReportPath),
      markdown: toRelativePath(root, markdownReportPath),
      sarif: toRelativePath(root, sarifReportPath),
    },
    documentationPaths: buildDocumentationPaths(root, 'feature-security-audit'),
    recommendedReadOrder: buildRecommendedReadOrder(root, 'feature-security-audit'),
    repoSignals: buildRepoSignals(root),
    findings: uniqueFindings,
  };
  const sarifPayload = buildSarifReport({
    feature,
    generatedAt,
    findings: uniqueFindings,
    scannedFilesCount,
    summary,
    categorySummary,
    riskScore,
    riskBand,
    strict,
  });

  fs.writeFileSync(markdownReportPath, `${markdownLines.join('\n')}\n`, 'utf8');
  fs.writeFileSync(jsonReportPath, `${JSON.stringify(jsonPayload, null, 2)}\n`, 'utf8');
  fs.writeFileSync(sarifReportPath, `${JSON.stringify(sarifPayload, null, 2)}\n`, 'utf8');

  return {
    generatedAt,
    summary,
    categorySummary,
    findings: uniqueFindings,
    manualReviewQueue,
    risk: {
      score: riskScore,
      band: riskBand,
    },
    markdownReportPath,
    jsonReportPath,
    sarifReportPath,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }
  if (!args.feature) {
    printUsage();
    process.exit(1);
  }

  const root = normalizePath(args.root);
  const feature = args.feature.trim();

  try {
    const changedFiles = resolveChangedFiles(root, args);
    const result = auditFeature({
      root,
      feature,
      strict: args.strict,
      includeTests: args.includeTests,
      reportDir: args.reportDir,
      changedFiles,
    });

    console.log(`[feature-security-audit] Feature: ${feature}`);
    console.log(
      `[feature-security-audit] Findings -> critical:${result.summary.critical} high:${result.summary.high} medium:${result.summary.medium} low:${result.summary.low} info:${result.summary.info}`
    );
    console.log(`[feature-security-audit] Markdown report: ${toRelativePath(root, result.markdownReportPath)}`);
    console.log(`[feature-security-audit] JSON report: ${toRelativePath(root, result.jsonReportPath)}`);
    console.log(`[feature-security-audit] SARIF report: ${toRelativePath(root, result.sarifReportPath)}`);

    if (args.strict && (result.summary.critical > 0 || result.summary.high > 0)) {
      process.exit(2);
    }
  } catch (error) {
    console.error(`[feature-security-audit] Failed: ${error.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  auditFeature,
  buildSarifReport,
  classifyInterpolationRisk,
  loadSuppressions,
  parseArgs,
  splitOrBranches,
  findFeatureRegistryEntry,
  hasNavigatorRouteRegistration,
};
