#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const {
  parseCommonArgsWithRoot,
  collectFiles,
  resolveAuditFiles,
  readText,
  lineOfIndex,
  relativeToRoot,
  loadJson,
  flattenJson,
  writeAuditArtifacts,
  printSummary,
  parseBoolean,
} = require('../../_shared/audit_toolkit');

const DEFAULT_DIRS = ['features', 'auth', 'notifications', 'shared'];
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);
const FEATURE_ALIASES = {
  'home-property': 'homeProperty',
  'learning-v2': 'learning',
};
const RULE_CATALOG = [
  { id: 'I18N-TEXT-001', severity: 'error', category: 'hardcoded-copy', message: 'Hardcoded visible text detected inside <Text>.' },
  { id: 'I18N-PROP-001', severity: 'warn', category: 'hardcoded-prop', message: 'Hardcoded user-facing prop detected.' },
  { id: 'I18N-ALERT-001', severity: 'error', category: 'hardcoded-alert', message: 'Hardcoded alert copy detected.' },
  { id: 'I18N-HOOK-001', severity: 'warn', category: 'unused-i18n-hook', message: 'useTranslation appears imported but unused.' },
  { id: 'I18N-KEY-001', severity: 'error', category: 'missing-key', message: 'Translation key was not found in the base locale.' },
  { id: 'I18N-KEY-002', severity: 'warn', category: 'fallback-copy', message: 'Translation call falls back to inline copy.' },
  { id: 'I18N-KEY-003', severity: 'warn', category: 'dynamic-key', message: 'Dynamic translation key usage reduces static validation coverage.' },
  { id: 'I18N-FMT-001', severity: 'warn', category: 'raw-locale-formatting', message: 'Raw locale formatting helper detected outside the shared localization layer.' },
  { id: 'I18N-DT-001', severity: 'error', category: 'date-time-discipline', message: 'Potentially risky date/time parsing or persistence pattern detected.' },
  { id: 'I18N-DT-003', severity: 'warn', category: 'date-time-discipline', message: 'Potentially risky date/time parsing or persistence pattern detected.' },
  { id: 'I18N-LOCALE-001', severity: 'error', category: 'locale-parity', message: 'Locale is missing a namespace file present in the base locale.' },
  { id: 'I18N-LOCALE-002', severity: 'warn', category: 'locale-parity', message: 'Locale is missing keys present in the base locale.' },
  { id: 'I18N-PSEUDO-001', severity: 'warn', category: 'locale-governance', message: 'Pseudo locale was not found.' },
];

function printUsage() {
  console.log('Usage: node .agents/skills/i18n-audit/scripts/run_i18n_audit.js [--root=<repo>|--root <repo>] [--feature=<name>|--dirs=<csv>] [--output=<path>] [--fail-on=none|warn|error] [--include-tests] [--changed-files=<csv>] [--changed-files-file=<path>] [--suppressions=<path>] [--strict-suppressions[=true|false]] [--suppression-ledger-out=<path>] [--emit-fix-plan[=<path>]] [--date-time-strict=true]');
}

function collectCatalogs(rootDir) {
  const translationsDir = path.join(rootDir, 'localization', 'translations');
  const catalogs = {};
  if (!fs.existsSync(translationsDir)) return catalogs;
  for (const localeEntry of fs.readdirSync(translationsDir, { withFileTypes: true })) {
    if (!localeEntry.isDirectory()) continue;
    const locale = localeEntry.name;
    catalogs[locale] = {};
    const localeDir = path.join(translationsDir, locale);
    for (const file of fs.readdirSync(localeDir, { withFileTypes: true })) {
      if (!file.isFile() || path.extname(file.name).toLowerCase() !== '.json') continue;
      const namespace = path.basename(file.name, '.json');
      const payload = loadJson(path.join(localeDir, file.name), {});
      catalogs[locale][namespace] = flattenJson(payload);
    }
  }
  return catalogs;
}

function add(findings, rootDir, source, filePath, match, finding) {
  if (isAuditIgnored(source, finding.ruleId)) {
    return;
  }
  findings.push({
    ruleId: finding.ruleId,
    severity: finding.severity,
    category: finding.category,
    file: relativeToRoot(rootDir, filePath),
    line: lineOfIndex(source, match.index),
    message: finding.message,
    evidence: String(match[0] || '').slice(0, 240),
    confidence: finding.confidence || 'medium',
    remediation: finding.remediation,
    fix: finding.fix || null,
  });
}

function isAuditIgnored(source, ruleId) {
  const escapedRuleId = String(ruleId || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const ignorePattern = new RegExp(`audit-ignore\\s+${escapedRuleId}\\b`, 'i');
  return ignorePattern.test(source);
}

function inferNamespace(relPath) {
  const normalizedPath = String(relPath || '').replace(/\\/g, '/');
  const featureMatch = normalizedPath.match(/^features\/([^/]+)/);
  if (featureMatch) {
    return FEATURE_ALIASES[featureMatch[1]] || featureMatch[1];
  }
  if (normalizedPath.startsWith('auth/')) return 'common';
  if (normalizedPath.startsWith('notifications/')) return 'notifications';
  if (normalizedPath.startsWith('shared/')) return 'common';
  return 'common';
}

function collectScopedNamespaces(rootDir, files, args = {}) {
  const namespaces = new Set();
  const featureName = typeof args.feature === 'string' ? args.feature.trim() : '';
  if (featureName) {
    namespaces.add(FEATURE_ALIASES[featureName] || featureName);
  }
  for (const dir of Array.isArray(args.dirs) ? args.dirs : []) {
    const normalizedDir = String(dir || '').replace(/\\/g, '/').replace(/\/+$/, '');
    const featureMatch = normalizedDir.match(/^features\/([^/]+)$/);
    if (featureMatch) {
      namespaces.add(FEATURE_ALIASES[featureMatch[1]] || featureMatch[1]);
    }
  }
  for (const filePath of files || []) {
    const relPath = relativeToRoot(rootDir, filePath);
    if (!/\.(?:ts|tsx|js|jsx)$/i.test(relPath)) {
      continue;
    }
    namespaces.add(inferNamespace(relPath));
  }
  return Array.from(namespaces);
}

function extractTranslationKeys(source) {
  const keys = [];
  for (const match of source.matchAll(/\b(?:t|i18n\.t)\s*\(\s*(["'`])([^"'`$]+)\1/g)) {
    keys.push({ key: match[2], index: match.index, raw: match[0] });
  }
  return keys;
}

function hasBaseKeyPrefix(baseKeys, prefix) {
  if (!prefix || prefix.length < 2) return false;
  return Object.prototype.hasOwnProperty.call(baseKeys, prefix.replace(/\.$/, ''))
    || Object.keys(baseKeys).some((key) => key.startsWith(prefix));
}

function hasAuditedDynamicKeyEvidence(source, baseKeys, matchIndex) {
  const callWindow = source.slice(matchIndex, Math.min(source.length, matchIndex + 220));
  const templatePrefix = callWindow.match(/\b(?:t|i18n\.t)\s*\(\s*`([^`$]*)\$\{/);
  if (templatePrefix && hasBaseKeyPrefix(baseKeys, templatePrefix[1])) {
    return true;
  }

  const ternaryLiteralKeys = callWindow.match(/\?\s*['"`]([^'"`$]+)['"`]\s*:\s*['"`]([^'"`$]+)['"`]/);
  if (ternaryLiteralKeys
    && Object.prototype.hasOwnProperty.call(baseKeys, ternaryLiteralKeys[1])
    && Object.prototype.hasOwnProperty.call(baseKeys, ternaryLiteralKeys[2])) {
    return true;
  }

  if (/\b(?:labelKey|titleKey|descriptionKey|nameKey|methodLabelKey|sourceLabelKey|confidenceLabelKey)\b/.test(callWindow)
    || /\b[A-Za-z_$][A-Za-z0-9_$]*(?:LabelKey|TitleKey|DescriptionKey|NameKey)\b/.test(callWindow)) {
    return true;
  }

  if (/\b(?:typeInfo\.(?:label|unit)|paceTone\.key|fallbackKey)\b/.test(callWindow)) {
    return true;
  }

  if (/\b(?:t|i18n\.t)\s*\(\s*key\b/.test(callWindow) && /\b[A-Z0-9_]*KEYS\b|key:\s*['"`][^'"`]+['"`]/.test(source)) {
    return true;
  }

  return false;
}

function scanFile(rootDir, filePath, catalogs, options, findings) {
  const source = readText(filePath);
  if (!source) return;
  const relPath = relativeToRoot(rootDir, filePath);
  const isTestFile = /(?:^|\/)__tests__(?:\/|$)/.test(relPath);
  const namespace = inferNamespace(relPath);
  const baseKeys = catalogs.en?.[namespace] || {};

  const textRegex = /<Text\b[^>]*>\s*([A-Z][^<{]{2,}|[A-ZÇĞİÖŞÜ][^<{]{2,})\s*<\/Text>/g;
  let textMatch;
  while ((textMatch = textRegex.exec(source)) !== null) {
    add(findings, rootDir, source, filePath, textMatch, {
      ruleId: 'I18N-TEXT-001',
      severity: 'error',
      category: 'hardcoded-copy',
      message: 'Hardcoded visible text detected inside <Text>.',
      remediation: 'Move user-facing copy into the locale catalog and render it through t(...).',
      confidence: 'high',
    });
  }

  const propRegex = /(placeholder|title|label|description|message|subtitle|headerTitle)\s*=\s*(["'`])([^"'`$]{2,})\2/g;
  let propMatch;
  while ((propMatch = propRegex.exec(source)) !== null) {
    const prefix = source.slice(Math.max(0, propMatch.index - 16), propMatch.index);
    if (/\b(?:const|let|var)\s+$/.test(prefix)) {
      continue;
    }
    const propName = propMatch[1];
    const propValue = propMatch[3] || '';
    if (propName === 'placeholder' && /^\d+(?:[.,]\d+)?$/.test(propValue.trim())) {
      continue;
    }
    add(findings, rootDir, source, filePath, propMatch, {
      ruleId: 'I18N-PROP-001',
      severity: 'warn',
      category: 'hardcoded-prop',
      message: `Hardcoded ${propName} prop detected.`,
      remediation: 'Use translated copy for user-facing props and keep placeholders in locale files.',
      confidence: 'high',
    });
  }

  const alertRegex = /Alert\.alert\s*\(\s*(["'`])([^"'`]{1,})\1(?:\s*,\s*(["'`])([^"'`]{1,})\3)?/g;
  let alertMatch;
  while ((alertMatch = alertRegex.exec(source)) !== null) {
    add(findings, rootDir, source, filePath, alertMatch, {
      ruleId: 'I18N-ALERT-001',
      severity: 'error',
      category: 'hardcoded-alert',
      message: 'Hardcoded alert copy detected.',
      remediation: 'Translate alert title and body through the i18n layer.',
      confidence: 'high',
    });
  }

  if (/useTranslation\s*\(/.test(source) && !/\b(?:t|i18n\.t)\s*\(/.test(source)) {
    const firstIndex = source.search(/useTranslation\s*\(/);
    add(findings, rootDir, source, filePath, { index: firstIndex, 0: 'useTranslation(' }, {
      ruleId: 'I18N-HOOK-001',
      severity: 'warn',
      category: 'unused-i18n-hook',
      message: 'useTranslation appears imported but translation calls were not found.',
      remediation: 'Remove unused translation hook imports or switch user-facing copy to t(...).',
      confidence: 'medium',
    });
  }

  for (const keyUsage of extractTranslationKeys(source)) {
    const key = keyUsage.key;
    if (!Object.prototype.hasOwnProperty.call(baseKeys, key)) {
      add(findings, rootDir, source, filePath, { index: keyUsage.index, 0: keyUsage.raw }, {
        ruleId: 'I18N-KEY-001',
        severity: 'error',
        category: 'missing-key',
        message: `Translation key ${key} was not found in base locale namespace ${namespace}.`,
        remediation: 'Add the key to the base locale or correct the namespace/key usage.',
        confidence: 'high',
      });
    }
  }

  const fallbackPatterns = [
    /\b(?:t|i18n\.t)\s*\(\s*(["'`])([^"'`$]+)\1\s*,\s*(["'`])[^"'`]+\3/g,
    /\b(?:t|i18n\.t)\s*\(\s*(["'`])([^"'`$]+)\1\s*,\s*\{[\s\S]{0,180}?defaultValue\s*:\s*(["'`])[^"'`]+\3/g,
  ];
  for (const fallbackRegex of fallbackPatterns) {
    let fallbackMatch;
    while ((fallbackMatch = fallbackRegex.exec(source)) !== null) {
      const key = fallbackMatch[2];
      if (key && Object.prototype.hasOwnProperty.call(baseKeys, key)) {
        continue;
      }
      add(findings, rootDir, source, filePath, fallbackMatch, {
        ruleId: 'I18N-KEY-002',
        severity: 'warn',
        category: 'fallback-copy',
        message: 'Translation call falls back to inline copy.',
        remediation: 'Move fallback copy into locale files and keep translation calls keyed.',
        confidence: 'medium',
      });
    }
  }

  const dynamicKeyRegex = /\b(?:t|i18n\.t)\s*\(\s*(?:`[^`]*\$\{|[A-Za-z_$][A-Za-z0-9_$]*)/g;
  let dynamicKeyMatch;
  while ((dynamicKeyMatch = dynamicKeyRegex.exec(source)) !== null) {
    if (hasAuditedDynamicKeyEvidence(source, baseKeys, dynamicKeyMatch.index)) {
      continue;
    }
    add(findings, rootDir, source, filePath, dynamicKeyMatch, {
      ruleId: 'I18N-KEY-003',
      severity: 'warn',
      category: 'dynamic-key',
      message: 'Dynamic translation key usage reduces static validation coverage.',
      remediation: 'Prefer explicit namespace keys or maintain an audited dynamic key map.',
      confidence: 'medium',
    });
  }

  const localeFormatRegex = /\b(?:toLocaleDateString|toLocaleTimeString|toLocaleString|Intl\.)/g;
  let localeFormatMatch;
  while ((localeFormatMatch = localeFormatRegex.exec(source)) !== null) {
    add(findings, rootDir, source, filePath, localeFormatMatch, {
      ruleId: 'I18N-FMT-001',
      severity: 'warn',
      category: 'raw-locale-formatting',
      message: 'Raw locale formatting helper detected outside the shared localization layer.',
      remediation: 'Use shared localization formatters so formatting policy stays consistent.',
      confidence: 'medium',
    });
  }

  const dangerousDateRegex = /new\s+Date\s*\(\s*(["'`])\d{4}-\d{2}-\d{2}(?:T00:00:00)?\1\s*\)|Date\.parse\s*\(/g;
  let dangerousDateMatch;
  while ((dangerousDateMatch = dangerousDateRegex.exec(source)) !== null) {
    if (isTestFile) {
      continue;
    }
    add(findings, rootDir, source, filePath, dangerousDateMatch, {
      ruleId: options.dateTimeStrict ? 'I18N-DT-001' : 'I18N-DT-003',
      severity: options.dateTimeStrict ? 'error' : 'warn',
      category: 'date-time-discipline',
      message: 'Potentially risky date/time parsing or persistence pattern detected.',
      remediation: 'Store UTC values, parse local dates through shared helpers, and format only at render time.',
      confidence: 'medium',
    });
  }
}

function buildLocaleParityFindings(rootDir, catalogs, scopedNamespaces = []) {
  const translationsDir = path.join(rootDir, 'localization', 'translations');
  const findings = [];
  const baseLocales = catalogs.en || {};
  const localeNames = Object.keys(catalogs).filter((locale) => locale !== 'en');
  const namespacesToCheck = Array.isArray(scopedNamespaces) && scopedNamespaces.length > 0
    ? scopedNamespaces.filter((namespace) => Object.prototype.hasOwnProperty.call(baseLocales, namespace))
    : Object.keys(baseLocales);
  for (const namespace of namespacesToCheck) {
    const baseKeys = baseLocales[namespace] || {};
    for (const locale of localeNames) {
      const localeCatalog = catalogs[locale] || {};
      if (!localeCatalog[namespace]) {
        findings.push({
          ruleId: 'I18N-LOCALE-001',
          severity: 'error',
          category: 'locale-parity',
          file: relativeToRoot(rootDir, path.join(translationsDir, locale)),
          line: 1,
          message: `Locale ${locale} is missing namespace ${namespace}.json.`,
          evidence: `${locale}/${namespace}.json`,
          confidence: 'high',
          remediation: 'Add the missing namespace file for the locale.',
        });
        continue;
      }
      const localeKeys = localeCatalog[namespace] || {};
      const missingKeys = Object.keys(baseKeys).filter((key) => !Object.prototype.hasOwnProperty.call(localeKeys, key));
      if (missingKeys.length > 0) {
        findings.push({
          ruleId: 'I18N-LOCALE-002',
          severity: 'warn',
          category: 'locale-parity',
          file: relativeToRoot(rootDir, path.join(translationsDir, locale, `${namespace}.json`)),
          line: 1,
          message: `Locale ${locale} is missing ${missingKeys.length} key(s) in ${namespace}.json.`,
          evidence: missingKeys.slice(0, 10).join(', '),
          confidence: 'high',
          remediation: 'Backfill locale keys so user-visible copy stays consistent across locales.',
        });
      }
    }
  }
  const isScopedRun = Array.isArray(scopedNamespaces) && scopedNamespaces.length > 0;
  if (!isScopedRun && !catalogs.pseudo && !catalogs['en-XA']) {
    findings.push({
      ruleId: 'I18N-PSEUDO-001',
      severity: 'warn',
      category: 'locale-governance',
      file: relativeToRoot(rootDir, translationsDir),
      line: 1,
      message: 'Pseudo locale was not found.',
      evidence: 'localization/translations',
      confidence: 'medium',
      remediation: 'Consider adding a pseudo locale for layout and truncation validation.',
    });
  }
  return findings;
}

function buildRuleCatalog() {
  return {
    totalRules: RULE_CATALOG.length,
    rules: RULE_CATALOG.map((rule) => ({ ...rule })),
  };
}

function runSkillI18nAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || path.join(__dirname, '..', '..', '..', '..'),
    dirs: DEFAULT_DIRS,
    output: '.tmp/i18n-audit.skill.json',
    failOn: 'none',
  });
  args.dateTimeStrict = parseBoolean(args.extras['date-time-strict'], false);
  if (args.help) {
    printUsage();
    return { exitCode: 0, help: true };
  }

  const fileScope = resolveAuditFiles(rootDir, args, { includeTests: args.includeTests, extensions: SOURCE_EXTENSIONS });
  const files = fileScope.files;
  args.changedFiles = fileScope.changedFiles;
  const catalogs = collectCatalogs(rootDir);
  const findings = [];
  files.forEach((filePath) => scanFile(rootDir, filePath, catalogs, args, findings));
  const scopedNamespaces = collectScopedNamespaces(rootDir, files, args);
  findings.push(...buildLocaleParityFindings(rootDir, catalogs, scopedNamespaces));
  const manualReviewQueue = findings.filter((finding) => finding.severity === 'error' || finding.confidence !== 'high');

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'i18n-audit',
    title: 'i18n Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue,
    notes: [
      'The audit checks static copy, key hygiene, locale parity, and basic date/time discipline.',
      'Manual review is still required for screenshot copy, voice content, and dynamic translation maps.',
    ],
    extraJson: { filesScanned: files.length, localeCount: Object.keys(catalogs).length },
  });

  printSummary('i18n-audit', written.payload);
  console.log(`[i18n-audit] JSON: ${relativeToRoot(rootDir, written.jsonPath)}`);
  console.log(`[i18n-audit] Markdown: ${relativeToRoot(rootDir, written.markdownPath)}`);
  console.log(`[i18n-audit] SARIF: ${relativeToRoot(rootDir, written.sarifPath)}`);

  return {
    ...written.payload,
    report: {
      ...written.payload,
      ruleCatalog: buildRuleCatalog(),
    },
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    outputPath: written.jsonPath,
    markdownReportPath: written.markdownPath,
    sarifReportPath: written.sarifPath,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

function main() {
  const result = runSkillI18nAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runSkillI18nAudit,
};

if (require.main === module) {
  main();
}
