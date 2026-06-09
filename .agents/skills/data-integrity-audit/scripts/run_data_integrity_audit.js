#!/usr/bin/env node
const path = require('path');
const {
  parseCommonArgsWithRoot,
  collectFiles,
  resolveAuditFiles,
  readText,
  lineOfIndex,
  relativeToRoot,
  writeAuditArtifacts,
  printSummary,
} = require('../../_shared/audit_toolkit');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
let ACTIVE_ROOT = ROOT;
const DEFAULT_DIRS = ['features', 'services', 'database', 'shared', 'auth', 'notifications'];
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.sql']);

function printUsage() {
  console.log('Usage: node .agents/skills/data-integrity-audit/scripts/run_data_integrity_audit.js [--feature=<name>|--dirs=<csv>] [--output=<path>] [--fail-on=none|warn|error] [--include-tests] [--changed-files=<csv>] [--changed-files-file=<path>] [--suppressions=<path>] [--strict-suppressions[=true|false]] [--suppression-ledger-out=<path>] [--emit-fix-plan[=<path>]] [--root=<repo-root>]');
}

function add(findings, source, filePath, match, finding) {
  findings.push({
    ruleId: finding.ruleId,
    severity: finding.severity,
    category: finding.category,
    file: relativeToRoot(ACTIVE_ROOT, filePath),
    line: lineOfIndex(source, match.index),
    message: finding.message,
    evidence: String(match[0] || '').slice(0, 260),
    confidence: finding.confidence || 'medium',
    remediation: finding.remediation,
    fix: finding.fix || null,
  });
}

function scanRegex(source, regex, callback) {
  let match;
  while ((match = regex.exec(source)) !== null) {
    callback(match);
  }
}

function isJoinBuiltStatement(source, startIndex) {
  const nearby = source.slice(startIndex, Math.min(source.length, startIndex + 320));
  return /\]\s*\.\s*join\s*\(/.test(nearby);
}

function countTopLevelParams(source) {
  let count = 0;
  let current = '';
  let depthParen = 0;
  let depthBracket = 0;
  let depthBrace = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let escaped = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    current += char;

    if (escaped) {
      escaped = false;
      continue;
    }
    if (char === '\\') {
      escaped = true;
      continue;
    }

    if (!inDouble && !inTemplate && char === '\'' ) {
      inSingle = !inSingle;
      continue;
    }
    if (!inSingle && !inTemplate && char === '"') {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble && char === '`') {
      inTemplate = !inTemplate;
      continue;
    }
    if (inSingle || inDouble || inTemplate) {
      continue;
    }

    if (char === '(') depthParen += 1;
    else if (char === ')') depthParen = Math.max(0, depthParen - 1);
    else if (char === '[') depthBracket += 1;
    else if (char === ']') depthBracket = Math.max(0, depthBracket - 1);
    else if (char === '{') depthBrace += 1;
    else if (char === '}') depthBrace = Math.max(0, depthBrace - 1);

    if (char === ',' && depthParen === 0 && depthBracket === 0 && depthBrace === 0) {
      if (current.slice(0, -1).trim()) count += 1;
      current = '';
    }
  }

  if (current.trim()) count += 1;
  return count;
}

function findCallCloseIndex(source, openParenIndex) {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let escaped = false;

  for (let index = openParenIndex; index < source.length; index += 1) {
    const char = source[index];

    if (escaped) {
      escaped = false;
      continue;
    }
    if (char === '\\') {
      escaped = true;
      continue;
    }
    if (!inDouble && !inTemplate && char === '\'') {
      inSingle = !inSingle;
      continue;
    }
    if (!inSingle && !inTemplate && char === '"') {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble && char === '`') {
      inTemplate = !inTemplate;
      continue;
    }
    if (inSingle || inDouble || inTemplate) {
      continue;
    }

    if (char === '(') depth += 1;
    if (char === ')') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }

  return -1;
}

function isAllowlistedSqlInterpolation(expression) {
  const normalized = String(expression || '').trim();
  if (!normalized) return false;
  if (/^[A-Z][A-Z0-9_]*$/.test(normalized)) return true;
  if (/^(localDateExpr|placeholders|[A-Za-z_$][A-Za-z0-9_$]*Placeholders)$/i.test(normalized)) return true;
  if (/^(getLocalDateExpression|getLocalTimeExpression)\s*\([^)]*\)$/i.test(normalized)) return true;
  if (/^(fields|updates|placeholders)\.join\(\s*['"`][^'"`]*['"`]\s*\)$/i.test(normalized)) return true;
  if (/^[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*$/.test(normalized)) {
    return /(Sql|SQL|Clause|Columns?|Limit|Alias|OrderBy|Select|Join|Where|Placeholder)/i.test(normalized);
  }
  return false;
}

function scanFile(filePath, findings) {
  const source = readText(filePath);
  const rel = relativeToRoot(ACTIVE_ROOT, filePath);
  if (!source) return;
  const isDataCritical = /(services|schemas|migrations|stores|database|sync-rules)/i.test(rel);

  if (isDataCritical) {
    scanRegex(source, /:\s*any\b|\bany\[]/g, (match) => add(findings, source, filePath, match, {
      ruleId: 'DATA-ANY-001',
      severity: 'warn',
      category: 'typing',
      message: 'any is used in a data-critical path.',
      remediation: 'Replace any with validated schema output or explicit domain types.',
      confidence: 'high',
    }));
  }

  scanRegex(source, /as\s+unknown\s+as\s+[A-Za-z_$][A-Za-z0-9_$<>]*/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'DATA-CAST-001',
    severity: 'warn',
    category: 'typing',
    message: 'Double assertion detected in a data path.',
    remediation: 'Validate the source value before narrowing it to the target type.',
    confidence: 'high',
  }));

  scanRegex(source, /\b[A-Za-z_$][A-Za-z0-9_$]*!\./g, (match) => add(findings, source, filePath, match, {
    ruleId: 'DATA-NONNULL-001',
    severity: 'warn',
    category: 'nullability',
    message: 'Non-null assertion on chained access detected.',
    remediation: 'Add explicit guards or fail fast before accessing the value.',
    confidence: 'medium',
  }));

  scanRegex(source, /JSON\.parse\s*\(/g, (match) => {
    const nearby = source.slice(Math.max(0, match.index - 160), Math.min(source.length, match.index + 200));
    if (!/try\s*\{/.test(nearby) && !/safeParse|safeJson/i.test(nearby)) {
      add(findings, source, filePath, match, {
        ruleId: 'DATA-JSON-001',
        severity: 'warn',
        category: 'parsing',
        message: 'JSON.parse appears without a nearby recovery guard.',
        remediation: 'Wrap JSON.parse in safe parsing helpers and validate the decoded shape.',
        confidence: 'medium',
      });
    }
  });

  scanRegex(source, /parseInt\s*\(/g, (match) => {
    const openParenIndex = source.indexOf('(', match.index);
    const closeIndex = findCallCloseIndex(source, openParenIndex);
    if (closeIndex < 0) return;
    const args = source.slice(openParenIndex + 1, closeIndex);
    if (countTopLevelParams(args) > 1) return;
    const callText = source.slice(match.index, closeIndex + 1);
    add(findings, source, filePath, { index: match.index, 0: callText }, {
      ruleId: 'DATA-PARSEINT-001',
      severity: 'warn',
      category: 'parsing',
      message: 'parseInt appears without an explicit radix.',
      remediation: 'Pass radix 10 (or the intended radix) and validate the parsed result.',
      confidence: 'high',
      fix: {
        description: 'Add radix 10 to the parseInt call.',
        automationLevel: 'safe',
        kind: 'replace-text',
        search: callText,
        replacement: callText.replace(/\)\s*$/, ', 10)'),
      },
    });
  });

  scanRegex(source, /\b(?:Number|parseFloat)\s*\([^)]*\)/g, (match) => {
    const nearby = source.slice(match.index, Math.min(source.length, match.index + 220));
    if (!/Number\.isFinite|isNaN|isFinite/.test(nearby)) {
      add(findings, source, filePath, match, {
        ruleId: 'DATA-NUM-001',
        severity: 'warn',
        category: 'numeric-validation',
        message: 'Numeric coercion appears without nearby finite/NaN validation.',
        remediation: 'Validate numeric coercions before persisting or deriving business logic from them.',
        confidence: 'medium',
      });
    }
  });

  scanRegex(source, /\bid\s*:\s*(?:Date\.now\(|Math\.random\(|new\s+Date\()/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'DATA-ID-001',
    severity: 'error',
    category: 'identity',
    message: 'Timestamp/random-generated ID detected in a write path.',
    remediation: 'Use stable UUID helpers or repository-standard ID generation.',
    confidence: 'high',
  }));

  scanRegex(source, /\b(?:amount|price|cost|balance|subtotal)\b[\s\S]{0,40}?[+\-*/][\s\S]{0,40}\b(?:amount|price|cost|balance|subtotal)\b/gi, (match) => add(findings, source, filePath, match, {
    ruleId: 'DATA-MONEY-001',
    severity: 'warn',
    category: 'money-arithmetic',
    message: 'Floating-point arithmetic on money-like fields detected.',
    remediation: 'Use integer cents or decimal-safe helpers for money arithmetic.',
    confidence: 'medium',
  }));

  scanRegex(source, /(['"`])\s*(?:SELECT|INSERT|UPDATE|DELETE)[\s\S]{0,260}?\1\s*\+/gi, (match) => add(findings, source, filePath, match, {
    ruleId: 'DATA-SQL-CONCAT-001',
    severity: 'error',
    category: 'sql',
    message: 'SQL string concatenation detected.',
    remediation: 'Parameterize values and keep only reviewed, allowlisted structural fragments dynamic.',
    confidence: 'high',
  }));

  scanRegex(source, /`\s*(?:SELECT|INSERT|UPDATE|DELETE)\s+[^`]{0,320}\$\{[^}]+\}[^`]*`/gi, (match) => {
    const expressions = Array.from(match[0].matchAll(/\$\{([^}]*)\}/g)).map((entry) => entry[1]);
    const hasOnlyAllowlistedInterpolations =
      expressions.length > 0 && expressions.every((expression) => isAllowlistedSqlInterpolation(expression));
    if (hasOnlyAllowlistedInterpolations) return;
    const risky = /where|order by|limit|offset|set|values|from/i.test(match[0]) && !hasOnlyAllowlistedInterpolations;
    add(findings, source, filePath, match, {
      ruleId: risky ? 'DATA-SQL-TEMPLATE-002' : 'DATA-SQL-TEMPLATE-001',
      severity: risky ? 'error' : 'warn',
      category: 'sql',
      message: risky ? 'High-risk SQL interpolation detected.' : 'Interpolated SQL template literal detected.',
      remediation: 'Remove untrusted interpolation from SQL structure and use placeholders instead.',
      confidence: risky ? 'high' : 'medium',
    });
  });

  scanRegex(source, /\b(?:db\.|database\.|tx\.)execute\s*\(\s*(["'`])([\s\S]{0,240}?)\1\s*,\s*\[([^\]]*)\]/g, (match) => {
    const placeholderCount = (match[2].match(/\?/g) || []).length;
    const paramCount = countTopLevelParams(match[3]);
    if (placeholderCount !== paramCount) {
      add(findings, source, filePath, match, {
        ruleId: 'DATA-SQL-PLACEHOLDER-001',
        severity: 'error',
        category: 'sql',
        message: `SQL placeholder count (${placeholderCount}) does not match bound params (${paramCount}).`,
        remediation: 'Align SQL placeholders and the bound params array.',
        confidence: 'high',
      });
    }
  });

  scanRegex(source, /(['"`])\s*(UPDATE\s+[A-Za-z_][A-Za-z0-9_.$"]*[\s\S]{0,260}?|DELETE\s+FROM\s+[A-Za-z_][A-Za-z0-9_.$"]*[\s\S]{0,260}?)\1/gi, (match) => {
    const statement = String(match[2] || '');
    const verb = /^\s*DELETE\b/i.test(statement) ? 'DELETE' : 'UPDATE';
    if (isJoinBuiltStatement(source, match.index)) {
      return;
    }
    if (verb === 'UPDATE' && (!/\bSET\b/i.test(statement) || /\bSET\s*$/i.test(statement))) {
      return;
    }
    if (verb === 'DELETE' && /\bFROM\s*$/i.test(statement)) {
      return;
    }
    if (!/\bwhere\b/i.test(statement)) {
      add(findings, source, filePath, match, {
        ruleId: 'DATA-SQL-WHERE-001',
        severity: 'error',
        category: 'sql',
        message: `${verb} statement appears without WHERE.`,
        remediation: 'Add an explicit predicate or move reviewed bulk operations into migrations/admin-only code.',
        confidence: 'high',
      });
    }
  });

  scanRegex(source, /\.\s*(update|delete)\s*\([^)]*\)(?![\s\S]{0,120}?\.\s*(?:eq|match|filter|in|contains|or)\s*\()/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'DATA-SUPABASE-FILTER-001',
    severity: 'error',
    category: 'supabase',
    message: `Supabase ${match[1]} appears without explicit row filters.`,
    remediation: 'Scope mutations with eq/match/filter before executing the write.',
    confidence: 'medium',
  }));

  scanRegex(source, /\.select\s*\(\s*['"`]\*['"`]\s*\)/g, (match) => add(findings, source, filePath, match, {
    ruleId: 'DATA-SUPABASE-SELECT-001',
    severity: 'warn',
    category: 'supabase',
    message: 'Supabase select(*) detected.',
    remediation: 'Select explicit columns to reduce schema drift and overfetch risk.',
    confidence: 'high',
  }));

  scanRegex(source, /\.(?:insert|update|upsert)\s*\(\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*\)/g, (match) => {
    if (/(payload|data|form|values|body)/i.test(match[1])) {
      add(findings, source, filePath, match, {
        ruleId: 'DATA-SUPABASE-VALIDATE-001',
        severity: 'warn',
        category: 'supabase',
        message: `Supabase mutation payload ${match[1]} appears without obvious validation context.`,
        remediation: 'Parse or normalize mutation payloads before insert/update/upsert calls.',
        confidence: 'medium',
      });
    }
  });
}

function runSkillDataIntegrityAudit(options = {}) {
    const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/data-integrity-audit.skill.json',
    failOn: 'none',
  });

  ACTIVE_ROOT = rootDir;

  if (args.help) {
    printUsage();
    return { exitCode: 0, help: true };
  }

  const fileScope = resolveAuditFiles(rootDir, args, { includeTests: args.includeTests, extensions: SOURCE_EXTENSIONS });
  const files = fileScope.files;
  args.changedFiles = fileScope.changedFiles;
  const findings = [];
  files.forEach((filePath) => scanFile(filePath, findings));
  const manualReviewQueue = findings.filter((finding) => finding.severity === 'error' || finding.confidence !== 'high');

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'data-integrity-audit',
    title: 'Data Integrity Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue,
    notes: [
      'This audit focuses on deterministic parsing, identity, SQL, placeholder, and Supabase write-shape risks.',
      'Error-level findings should be fixed before warning cleanup on changed scopes.',
      'Use --changed-files or --changed-files-file to scope the audit to an actual patch set.',
    ],
    extraJson: { filesScanned: files.length },
  });

  printSummary('data-integrity-audit', written.payload);
  console.log(`[data-integrity-audit] JSON: ${relativeToRoot(rootDir, written.jsonPath)}`);
  console.log(`[data-integrity-audit] Markdown: ${relativeToRoot(rootDir, written.markdownPath)}`);
  console.log(`[data-integrity-audit] SARIF: ${relativeToRoot(rootDir, written.sarifPath)}`);

  return {
    ...written.payload,
    report: written.payload,
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    outputPath: written.jsonPath,
    markdownReportPath: written.markdownPath,
    sarifReportPath: written.sarifPath,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
    outputPaths: {
      jsonPath: written.jsonPath,
      markdownPath: written.markdownPath,
      sarifPath: written.sarifPath,
    },
  };
}

function main() {
  const result = runSkillDataIntegrityAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runSkillAudit: runSkillDataIntegrityAudit,
  runSkillDataIntegrityAudit,
};

if (require.main === module) {
  main();
}
