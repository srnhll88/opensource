#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const {
  parseCommonArgsWithRoot,
  lineOfIndex,
  relativeToRoot,
  writeAuditArtifacts,
  printSummary,
  ensureDirForFile,
  parseBoolean,
  resolveAuditFiles,
  inferOwnerFromRelativePath,
  getRepoSummary,
  normalizeSlashes,
} = require('../../_shared/audit_toolkit');
const {
  parseOwnershipMap,
  parseTemplateExports,
  parseScreenMigrationDoc,
  parseUiAuditConfig,
  parseUiBaseline,
  readText,
} = require('../../_shared/repo_context');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
let ACTIVE_ROOT = ROOT;
const DEFAULT_DIRS = ['features', 'auth', 'games', 'notifications', 'shared', 'design-system-v2'];
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);
const BASELINE_FILE = '.ui-baseline.json';

function printUsage() {
  console.log('Usage: node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js [--mode=audit|report|baseline|gate|fix] [--dirs=<csv>] [--output=<path>] [--fail-on=none|warn|error|regression] [--include-tests] [--screens-only] [--changed-files=<csv>] [--changed-files-file=<path>] [--baseline=<path>] [--include-design-system-internals] [--suppressions=<path>] [--strict-suppressions[=true|false]] [--suppression-ledger-out=<path>] [--emit-fix-plan[=<path>]] [--root=<repo-root>]');
}

function normalizeImportSpecifier(specifier) {
  return normalizeSlashes(String(specifier || '').trim()).replace(/\.(?:tsx?|jsx?)$/i, '');
}

function makeFinding(filePath, source, index, rawEvidence, finding) {
  return {
    ruleId: finding.ruleId,
    severity: finding.severity,
    category: finding.category,
    file: relativeToRoot(ACTIVE_ROOT, filePath),
    line: lineOfIndex(source, index),
    message: finding.message,
    evidence: String(rawEvidence || '').slice(0, 240),
    confidence: finding.confidence || 'medium',
    remediation: finding.remediation,
    fix: finding.fix || null,
    owner: inferOwnerFromRelativePath(relativeToRoot(ACTIVE_ROOT, filePath)),
  };
}

function sourceLineAt(source, index) {
  const lineStart = source.lastIndexOf('\n', Math.max(0, index - 1)) + 1;
  const lineEnd = source.indexOf('\n', index);
  return source.slice(lineStart, lineEnd === -1 ? source.length : lineEnd);
}

function previousSourceLine(source, index) {
  const lineStart = source.lastIndexOf('\n', Math.max(0, index - 1)) + 1;
  if (lineStart <= 0) return '';
  const previousEnd = lineStart - 1;
  const previousStart = source.lastIndexOf('\n', Math.max(0, previousEnd - 1)) + 1;
  return source.slice(previousStart, previousEnd);
}

function suppressionMentionsRule(comment, ruleId) {
  return comment.includes(ruleId) || /\bdesign-system\b|\bds-audit\b/i.test(comment);
}

function isSuppressedAtIndex(source, index, ruleId) {
  const currentLine = sourceLineAt(source, index);
  if (/ds-audit-ignore-line/i.test(currentLine) && suppressionMentionsRule(currentLine, ruleId)) {
    return true;
  }

  const previousLine = previousSourceLine(source, index);
  return /ds-audit-ignore-next-line/i.test(previousLine) && suppressionMentionsRule(previousLine, ruleId);
}

function pushFinding(findings, filePath, source, index, rawEvidence, finding) {
  if (isSuppressedAtIndex(source, index, finding.ruleId)) {
    return;
  }
  findings.push(makeFinding(filePath, source, index, rawEvidence, finding));
}

function buildImportFix(entry, replacementSpecifier) {
  return {
    description: `Normalize the import to ${replacementSpecifier}.`,
    automationLevel: 'safe',
    kind: 'replace-text',
    search: entry.specifier,
    replacement: replacementSpecifier,
  };
}

function scanRegex(findings, filePath, source, regex, builder) {
  let match;
  while ((match = regex.exec(source)) !== null) {
    const finding = builder(match);
    if (!finding) continue;
    pushFinding(findings, filePath, source, match.index, match[0], finding);
  }
}

function loadFeatureDocs(rootDir, dirs) {
  const features = new Set();
  for (const dir of dirs || []) {
    const normalized = normalizeSlashes(dir);
    const featureMatch = normalized.match(/^features\/([^/]+)/);
    if (featureMatch) features.add(featureMatch[1]);
  }
  const docs = {};
  for (const feature of features) {
    const featureDir = path.join(rootDir, 'features', feature);
    docs[feature] = parseScreenMigrationDoc(featureDir);
  }
  return docs;
}

function normalizePolicy(raw) {
  return {
    ignoredDirs: Array.isArray(raw.ignoredDirs) ? raw.ignoredDirs.map((value) => String(value)) : [],
    allowedSpacingValues: new Set(Array.isArray(raw.allowedSpacingValues) ? raw.allowedSpacingValues.map(Number).filter(Number.isFinite) : []),
    allowedRadiusValues: new Set(Array.isArray(raw.allowedRadiusValues) ? raw.allowedRadiusValues.map(Number).filter(Number.isFinite) : []),
    allowedZIndexValues: new Set(Array.isArray(raw.allowedZIndexValues) ? raw.allowedZIndexValues.map(Number).filter(Number.isFinite) : []),
    allowedNamedColors: new Set(Array.isArray(raw.allowedNamedColors) ? raw.allowedNamedColors.map((value) => String(value).toLowerCase()) : []),
    allowedTypography: {
      fontSize: new Set(Array.isArray(raw.allowedTypography?.fontSize) ? raw.allowedTypography.fontSize.map(Number).filter(Number.isFinite) : []),
      lineHeight: new Set(Array.isArray(raw.allowedTypography?.lineHeight) ? raw.allowedTypography.lineHeight.map(Number).filter(Number.isFinite) : []),
      letterSpacing: new Set(Array.isArray(raw.allowedTypography?.letterSpacing) ? raw.allowedTypography.letterSpacing.map(Number).filter(Number.isFinite) : []),
      fontWeight: new Set(Array.isArray(raw.allowedTypography?.fontWeight) ? raw.allowedTypography.fontWeight.map(String) : []),
    },
  };
}

function isIgnoredByPolicy(relativePath, policy) {
  const rel = normalizeSlashes(relativePath);
  return (policy.ignoredDirs || []).some((dir) => {
    const normalized = normalizeSlashes(String(dir || '')).replace(/^\.\//, '').replace(/\/$/, '');
    return normalized && (rel === normalized || rel.startsWith(`${normalized}/`) || rel.includes(`/${normalized}/`));
  });
}

function isRouteLevelScreen(relativePath) {
  const rel = normalizeSlashes(relativePath);
  if (/^design-system-v2\/components\/screen\//i.test(rel)) {
    return false;
  }
  if (/(?:^|\/)(?:screens?|screen-demos)\/index\.ts$/i.test(rel)) {
    return false;
  }
  return /(?:^|\/)(?:screens?|screen-demos)\//i.test(rel) || /Screen\.[jt]sx?$/i.test(rel);
}

function isUiBoundaryFile(relativePath, options = {}) {
  const rel = normalizeSlashes(relativePath);
  if (isIgnoredByPolicy(rel, options.policy)) return false;
  if (options.screensOnly) {
    if (rel.startsWith('shared/templates/')) return true;
    if (rel.startsWith('design-system-v2/')) {
      if (!options.includeDesignSystemInternals) return false;
      return /design-system-v2\/(?:components\/screen\/|components\/(?:index\.ts|InlineHeader\.(?:ts|tsx)|FocusRing\.(?:ts|tsx)|SafeView\.(?:ts|tsx))|forms\/index\.ts|forms\/FormWizard\.(?:ts|tsx)|forms\/advanced\/FormWizard\.(?:ts|tsx)|theme\/index\.ts|tokens\/index\.ts)/.test(rel);
    }
    return /(?:^|\/)(?:screens?|components?)\//i.test(rel) || /(?:Screen|Template)\.[jt]sx?$/i.test(rel);
  }
  if (rel.startsWith('design-system-v2/') && !options.includeDesignSystemInternals) return false;
  return true;
}

function classifyShellState(source, imports) {
  const sharedTemplateImport = imports.some((entry) => /shared\/templates$/.test(entry.normalized));
  const sharedTemplateDeepImport = imports.some((entry) => /shared\/templates\/.+/.test(entry.normalized));
  const canonicalScreenBarrelImport = imports.some((entry) => /design-system-v2\/components\/screen$/.test(entry.normalized));
  const directScreenFileImport = imports.some((entry) => /design-system-v2\/components\/screen\/Screen$/.test(entry.normalized));
  const safeViewImport = imports.some((entry) => /design-system-v2\/components\/SafeView$/.test(entry.normalized));
  const safeFrameImport = imports.some((entry) => /design-system-v2\/components\/screen\/SafeFrame$/.test(entry.normalized));
  return {
    sharedTemplateImport,
    sharedTemplateDeepImport,
    canonicalScreenBarrelImport,
    directScreenFileImport,
    safeViewImport,
    safeFrameImport,
    usesScreenJsx: /<Screen\b/.test(source),
    usesSafeViewJsx: /<SafeView\b/.test(source),
    usesSafeFrameJsx: /<SafeFrame\b/.test(source),
  };
}

function scanImports(filePath, source, imports, ownership, findings) {
  for (const entry of imports) {
    if (/design-system-v2\/forms\/.+/.test(entry.normalized) && !/design-system-v2\/forms$/.test(entry.normalized)) {
      pushFinding(findings, filePath, source, entry.index, entry.specifier, {
        ruleId: 'DS-FORM-001',
        severity: 'error',
        category: 'forms',
        message: 'App code imports forms from a deep design-system-v2/forms path instead of the public barrel.',
        remediation: 'Import form primitives from design-system-v2/forms so legacy wrappers and canonical exports stay centralized.',
        confidence: 'high',
        fix: buildImportFix(entry, 'design-system-v2/forms'),
      });
    }

    if (/design-system-v2\/components\/screen\/Screen$/.test(entry.normalized)) {
      pushFinding(findings, filePath, source, entry.index, entry.specifier, {
        ruleId: 'DS-IMPORT-002',
        severity: 'warn',
        category: 'imports',
        message: 'Screen is imported from the direct file path instead of the screen barrel.',
        remediation: 'Import { Screen } from design-system-v2/components/screen so screen-system exports stay stable across refactors.',
        confidence: 'high',
        fix: buildImportFix(entry, 'design-system-v2/components/screen'),
      });
    }

    if (/shared\/templates\/.+/.test(entry.normalized)) {
      pushFinding(findings, filePath, source, entry.index, entry.specifier, {
        ruleId: 'DS-TEMPLATE-004',
        severity: 'warn',
        category: 'templates',
        message: 'Shared template is imported from a deep file path instead of the shared/templates barrel.',
        remediation: 'Import templates from shared/templates to preserve the public screen-template surface.',
        confidence: 'high',
        fix: buildImportFix(entry, 'shared/templates'),
      });
    }

    for (const decision of ownership.decisions || []) {
      const nonCanonical = `design-system-v2/${decision.nonCanonical}`;
      const canonical = `design-system-v2/${decision.canonical}`;
      if (!decision.nonCanonical) continue;
      if (entry.normalized.endsWith(nonCanonical)) {
        pushFinding(findings, filePath, source, entry.index, entry.specifier, {
          ruleId: 'DS-IMPORT-001',
          severity: /legacy/i.test(decision.decision || '') ? 'error' : 'warn',
          category: 'imports',
          message: `${decision.family} is imported from a non-canonical design-system-v2 path.`,
          remediation: `Use the canonical path ${canonical} or the relevant public barrel instead of ${nonCanonical}.`,
          confidence: 'high',
          fix: buildImportFix(entry, canonical),
        });
      }
    }
  }
}

function scanShell(filePath, source, imports, featureDocs, findings) {
  const rel = relativeToRoot(ACTIVE_ROOT, filePath);
  const feature = rel.match(/^features\/([^/]+)/)?.[1] || '';
  const featureDoc = feature ? featureDocs[feature] : null;
  const shell = classifyShellState(source, imports);
  const isScreen = isRouteLevelScreen(rel);
  const baseName = path.basename(rel, path.extname(rel));

  if (shell.safeViewImport || shell.usesSafeViewJsx) {
    pushFinding(findings, filePath, source, shell.safeViewImport ? imports.find((entry) => /design-system-v2\/components\/SafeView$/.test(entry.normalized)).index : source.search(/<SafeView\b/), 'SafeView', {
      ruleId: 'DS-SHELL-002',
      severity: 'error',
      category: 'shell',
      message: 'SafeView is legacy compatibility only and should not be used for app screens.',
      remediation: 'Use shared/templates for standard screens or design-system-v2/components/screen for canonical Screen-based layouts.',
      confidence: 'high',
    });
  }

  if (shell.safeFrameImport || shell.usesSafeFrameJsx) {
    pushFinding(findings, filePath, source, shell.safeFrameImport ? imports.find((entry) => /design-system-v2\/components\/screen\/SafeFrame$/.test(entry.normalized)).index : source.search(/<SafeFrame\b/), 'SafeFrame', {
      ruleId: 'DS-SHELL-003',
      severity: 'error',
      category: 'shell',
      message: 'SafeFrame is a low-level legacy compatibility wrapper and should not be used for route-level app screens.',
      remediation: 'Migrate to shared/templates or the canonical Screen component.',
      confidence: 'high',
    });
  }

  if (isScreen && !shell.sharedTemplateImport && !shell.canonicalScreenBarrelImport && !shell.directScreenFileImport && !shell.usesScreenJsx && !shell.usesSafeViewJsx && !shell.usesSafeFrameJsx && !/recommended_template/i.test(source)) {
    pushFinding(findings, filePath, source, 0, rel, {
      ruleId: 'DS-SHELL-001',
      severity: 'error',
      category: 'shell',
      message: 'Route-level screen file does not appear to use a shared template or the canonical Screen shell.',
      remediation: 'Move the screen onto shared/templates where it matches an existing shell, or use design-system-v2/components/screen for canonical Screen composition.',
      confidence: 'medium',
    });
  }

  if (isScreen && shell.usesScreenJsx) {
    scanRegex(findings, filePath, source, /<Screen\b(?![^>]{0,220}?preset=)[^>]{0,260}>/g, () => ({
      ruleId: 'DS-SHELL-005',
      severity: 'warn',
      category: 'shell',
      message: 'Screen usage appears without an explicit preset.',
      remediation: 'Set a Screen preset so shell behavior stays reviewable and migration-safe.',
      confidence: 'medium',
    }));

    scanRegex(findings, filePath, source, /<Screen\b(?![^>]{0,220}?testID=)[^>]{0,260}>/g, () => ({
      ruleId: 'DS-SHELL-006',
      severity: 'warn',
      category: 'shell',
      message: 'Screen usage appears without testID.',
      remediation: 'Add a stable testID to route-level Screen usage so regression coverage and analytics hooks stay consistent.',
      confidence: 'medium',
    }));
  }

  if (featureDoc?.exists && isScreen && featureDoc.migratedScreens.includes(baseName) && !shell.sharedTemplateImport) {
    pushFinding(findings, filePath, source, 0, rel, {
      ruleId: 'DS-TEMPLATE-003',
      severity: 'warn',
      category: 'templates',
      message: `${baseName} is documented as templated in ${feature}/SCREEN_MIGRATION.md but the file does not import shared/templates.`,
      remediation: 'Confirm whether the migration doc is stale or the screen regressed away from the shared template layer.',
      confidence: 'low',
      fix: {
        description: 'Reconcile the migration doc with the current shared template usage before merge.',
        automationLevel: 'manual-review',
        kind: 'doc-or-code-reconciliation',
      },
    });
  }
}

function colorLiteralAllowed(value, policy) {
  const normalized = String(value || '').trim().toLowerCase();
  return policy.allowedNamedColors.has(normalized);
}

function numericAllowed(value, allowedSet) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && allowedSet.has(numeric);
}

function shouldSkipLiteralRules(relativePath, includeDesignSystemInternals) {
  const rel = normalizeSlashes(relativePath);
  if (!includeDesignSystemInternals && rel.startsWith('design-system-v2/')) return true;
  if (/^design-system-v2\/(?:tokens|theme|animations|accessibility)\//.test(rel)) return true;
  return false;
}

function scanLiteralRules(filePath, source, policy, findings, options) {
  const rel = relativeToRoot(ACTIVE_ROOT, filePath);
  if (shouldSkipLiteralRules(rel, options.includeDesignSystemInternals)) return;

  scanRegex(findings, filePath, source, /(?:color|backgroundColor|borderColor|shadowColor)\s*:\s*['"]([^'"]+)['"]/g, (match) => {
    const value = String(match[1] || '');
    if (/^#|^rgb\(|^rgba\(/i.test(value) || (!colorLiteralAllowed(value, policy) && /^[a-z]+$/i.test(value))) {
      return {
        ruleId: 'DS-THEME-001',
        severity: 'error',
        category: 'theme',
        message: 'Raw color literal detected in a style object.',
        remediation: 'Use design-system-v2 theme or token values instead of raw color literals.',
        confidence: 'high',
      };
    }
    return null;
  });

  scanRegex(findings, filePath, source, /\bcolor\s*=\s*['"]([^'"]+)['"]/g, (match) => {
    const value = String(match[1] || '');
    if (/^#|^rgb\(|^rgba\(/i.test(value) || (!colorLiteralAllowed(value, policy) && /^[a-z]+$/i.test(value))) {
      return {
        ruleId: 'DS-THEME-004',
        severity: 'warn',
        category: 'theme',
        message: 'Raw color literal detected in JSX props.',
        remediation: 'Route color props through shared theme helpers or design-system tokens.',
        confidence: 'high',
      };
    }
    return null;
  });

  if (/useColorScheme\s*\(/.test(source) && /from\s*['"]react-native['"]/.test(source)) {
    pushFinding(findings, filePath, source, source.search(/useColorScheme\s*\(/), 'useColorScheme(', {
      ruleId: 'DS-THEME-005',
      severity: 'warn',
      category: 'theme',
      message: 'Direct react-native useColorScheme usage detected in app code.',
      remediation: 'Use the design-system theme provider or color-scheme utilities instead of wiring theme state ad hoc.',
      confidence: 'medium',
    });
  }

  scanRegex(findings, filePath, source, /fontFamily\s*:\s*['"][^'"]+['"]/g, () => ({
    ruleId: 'DS-TYPE-001',
    severity: 'error',
    category: 'typography',
    message: 'Raw fontFamily literal detected.',
    remediation: 'Use typography tokens or shared text variants instead of hard-coded font families.',
    confidence: 'high',
  }));

  scanRegex(findings, filePath, source, /(fontSize|lineHeight|letterSpacing|fontWeight)\s*:\s*([-+]?[0-9]*\.?[0-9]+)/g, (match) => {
    const prop = String(match[1]);
    const value = Number(match[2]);
    if (!Number.isFinite(value)) return null;
    const allowSet = prop === 'fontSize'
      ? policy.allowedTypography.fontSize
      : prop === 'lineHeight'
        ? policy.allowedTypography.lineHeight
        : prop === 'letterSpacing'
          ? policy.allowedTypography.letterSpacing
          : policy.allowedTypography.fontWeight;
    if (allowSet instanceof Set && allowSet.has(prop === 'fontWeight' ? String(match[2]) : value)) return null;
    return {
      ruleId: 'DS-TYPE-002',
      severity: 'error',
      category: 'typography',
      message: `Raw ${prop} literal detected (${match[2]}).`,
      remediation: 'Use typography tokens or shared text variants instead of raw typography values.',
      confidence: 'high',
    };
  });

  scanRegex(findings, filePath, source, /(?:margin|padding|gap)(?:Top|Right|Bottom|Left|Horizontal|Vertical)?\s*:\s*([-+]?[0-9]*\.?[0-9]+)/g, (match) => {
    if (numericAllowed(match[1], policy.allowedSpacingValues)) return null;
    return {
      ruleId: 'DS-LAYOUT-001',
      severity: 'warn',
      category: 'layout',
      message: `Literal spacing value detected (${match[1]}).`,
      remediation: 'Use spacing tokens or shared layout helpers instead of raw numeric spacing.',
      confidence: 'medium',
    };
  });

  scanRegex(findings, filePath, source, /borderRadius\s*:\s*([-+]?[0-9]*\.?[0-9]+)/g, (match) => {
    if (numericAllowed(match[1], policy.allowedRadiusValues)) return null;
    return {
      ruleId: 'DS-LAYOUT-002',
      severity: 'warn',
      category: 'layout',
      message: `Literal borderRadius detected (${match[1]}).`,
      remediation: 'Use radius tokens rather than raw borderRadius literals.',
      confidence: 'high',
    };
  });

  scanRegex(findings, filePath, source, /(?:shadow(?:Color|Offset|Opacity|Radius)|elevation)\s*:/g, () => ({
    ruleId: 'DS-LAYOUT-003',
    severity: 'error',
    category: 'layout',
    message: 'Ad hoc shadow or elevation styling detected.',
    remediation: 'Use approved elevation tokens or shared surface components instead of per-file shadow definitions.',
    confidence: 'high',
  }));

  scanRegex(findings, filePath, source, /position\s*:\s*['"]absolute['"][^}]{0,160}?(?:top|left|right|bottom)\s*:\s*[-+]?[0-9]*\.?[0-9]+/g, () => ({
    ruleId: 'DS-LAYOUT-004',
    severity: 'warn',
    category: 'layout',
    message: 'Absolute positioning with hard-coded offsets detected.',
    remediation: 'Prefer shared layout primitives or document the exception where overlap is intentional.',
    confidence: 'medium',
  }));

  scanRegex(findings, filePath, source, /zIndex\s*:\s*([-+]?[0-9]*\.?[0-9]+)/g, (match) => {
    if (numericAllowed(match[1], policy.allowedZIndexValues)) return null;
    return {
      ruleId: 'DS-LAYOUT-005',
      severity: 'warn',
      category: 'layout',
      message: `Hard-coded zIndex detected (${match[1]}).`,
      remediation: 'Use layering tokens or document the stacking exception explicitly.',
      confidence: 'medium',
    };
  });

  scanRegex(findings, filePath, source, /Alert\.alert\s*\(/g, () => ({
    ruleId: 'DS-UX-002',
    severity: 'error',
    category: 'ux',
    message: 'Direct React Native Alert.alert usage detected.',
    remediation: 'Use the shared alert wrapper or the design-system notification surface so UX behavior stays consistent.',
    confidence: 'high',
  }));

  scanRegex(findings, filePath, source, /from\s*['"]expo-haptics['"]/g, () => ({
    ruleId: 'DS-UX-003',
    severity: 'warn',
    category: 'ux',
    message: 'Direct expo-haptics import detected.',
    remediation: 'Use the shared haptics wrapper instead of calling expo-haptics directly from feature UI.',
    confidence: 'high',
  }));

  scanRegex(findings, filePath, source, /<(TouchableOpacity|TouchableHighlight|TouchableWithoutFeedback)\b/g, () => ({
    ruleId: 'DS-UX-004',
    severity: 'error',
    category: 'ux',
    message: 'Legacy Touchable component detected in app UI.',
    remediation: 'Use Pressable or approved design-system interactive primitives instead of legacy Touchable components.',
    confidence: 'high',
  }));

  scanRegex(findings, filePath, source, /Dimensions\.get\s*\(\s*['"]window['"]\s*\)\.width/g, () => ({
    ruleId: 'DS-RESP-001',
    severity: 'warn',
    category: 'responsive',
    message: 'Ad hoc window-width breakpoint logic detected.',
    remediation: 'Prefer shared responsive helpers or design-system breakpoint utilities.',
    confidence: 'medium',
  }));

  scanRegex(findings, filePath, source, /useWindowDimensions\s*\([^)]*\)[^\n]{0,120}?(?:<|>|<=|>=)\s*\d+/g, () => ({
    ruleId: 'DS-RESP-002',
    severity: 'warn',
    category: 'responsive',
    message: 'Direct numeric breakpoint comparison with useWindowDimensions detected.',
    remediation: 'Prefer named responsive helpers instead of literal breakpoint math in feature UI.',
    confidence: 'medium',
  }));

  scanRegex(findings, filePath, source, /PixelRatio\./g, () => ({
    ruleId: 'DS-RESP-003',
    severity: 'warn',
    category: 'responsive',
    message: 'Direct PixelRatio usage detected.',
    remediation: 'Prefer design-system sizing primitives over ad hoc pixel-ratio calculations.',
    confidence: 'medium',
  }));

  scanRegex(findings, filePath, source, /duration\s*[:=]\s*{?\d{2,4}}?/g, () => ({
    ruleId: 'DS-MOTION-001',
    severity: 'warn',
    category: 'motion',
    message: 'Hard-coded animation duration detected.',
    remediation: 'Use motion tokens so reduced-motion behavior and timing stay coherent.',
    confidence: 'medium',
  }));
}

function parseImports(source) {
  const imports = [];
  for (const match of String(source || '').matchAll(/import[\s\S]*?from\s*['"]([^'"]+)['"]/g)) {
    imports.push({
      specifier: match[1],
      normalized: normalizeImportSpecifier(match[1]),
      index: match.index || 0,
      raw: match[0],
    });
  }
  return imports;
}

function dedupeFindings(findings) {
  const seen = new Set();
  return (findings || []).filter((finding) => {
    const key = [finding.ruleId, finding.file, finding.line, finding.message, finding.evidence].join('::');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function loadBaseline(baselinePath) {
  if (!baselinePath) return { exists: false, byRule: {}, errorCount: 0, warnCount: 0, path: BASELINE_FILE };
  if (normalizeSlashes(path.relative(ACTIVE_ROOT, baselinePath)) === BASELINE_FILE && fs.existsSync(baselinePath)) {
    return parseUiBaseline(ACTIVE_ROOT);
  }
  const data = (() => {
    try {
      return JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
    } catch (_error) {
      return null;
    }
  })();
  if (!data) return { exists: false, byRule: {}, errorCount: 0, warnCount: 0, path: relativeToRoot(ACTIVE_ROOT, baselinePath) };
  const byRule = {};
  if (data.byRule && typeof data.byRule === 'object') {
    for (const [ruleId, value] of Object.entries(data.byRule)) {
      byRule[ruleId] = typeof value === 'number' ? value : Number(value?.count || 0);
    }
  } else if (data.rules && typeof data.rules === 'object') {
    for (const [ruleId, value] of Object.entries(data.rules)) {
      byRule[ruleId] = Number(value?.count || 0);
    }
  }
  return {
    exists: true,
    path: relativeToRoot(ACTIVE_ROOT, baselinePath),
    version: Number(data.version || 0),
    generatedAt: data.generatedAt || '',
    filesScanned: Number(data.filesScanned || 0),
    errorCount: Number(data.errorCount || 0),
    warnCount: Number(data.warnCount || 0),
    byRule,
    raw: data,
  };
}

function computeRegressions(payload, baseline) {
  if (!baseline?.exists) return [];
  const regressions = [];
  const currentByRule = {};
  for (const [ruleId, info] of Object.entries(payload.summary.byRule || {})) {
    currentByRule[ruleId] = Number(info?.count || 0);
  }
  const ruleIds = new Set([...Object.keys(currentByRule), ...Object.keys(baseline.byRule || {})]);
  for (const ruleId of ruleIds) {
    const currentCount = currentByRule[ruleId] || 0;
    const baselineCount = Number(baseline.byRule?.[ruleId] || 0);
    if (currentCount > baselineCount) {
      regressions.push({ type: 'rule', key: ruleId, baseline: baselineCount, current: currentCount, delta: currentCount - baselineCount });
    }
  }
  if ((payload.summary.errorCount || 0) > Number(baseline.errorCount || 0)) {
    regressions.push({ type: 'severity', key: 'errorCount', baseline: Number(baseline.errorCount || 0), current: payload.summary.errorCount || 0, delta: (payload.summary.errorCount || 0) - Number(baseline.errorCount || 0) });
  }
  if ((payload.summary.warnCount || 0) > Number(baseline.warnCount || 0)) {
    regressions.push({ type: 'severity', key: 'warnCount', baseline: Number(baseline.warnCount || 0), current: payload.summary.warnCount || 0, delta: (payload.summary.warnCount || 0) - Number(baseline.warnCount || 0) });
  }
  return regressions.sort((a, b) => b.delta - a.delta || String(a.key).localeCompare(String(b.key)));
}

function writeBaselineFromPayload(payload, baselinePath) {
  const byRule = {};
  for (const [ruleId, info] of Object.entries(payload.summary.byRule || {})) {
    byRule[ruleId] = Number(info?.count || 0);
  }
  const baseline = {
    version: 1,
    generatedAt: payload.generatedAt,
    filesScanned: payload.summary.filesScanned || 0,
    errorCount: payload.summary.errorCount || 0,
    warnCount: payload.summary.warnCount || 0,
    byRule,
    scope: Array.isArray(payload.options?.dirs) ? payload.options.dirs : [],
  };
  ensureDirForFile(baselinePath);
  fs.writeFileSync(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`, 'utf8');
  return baseline;
}

function runFix(rootDir, dirs) {
  const files = resolveAuditFiles(rootDir, { dirs, changedFiles: [] }, { includeTests: false, extensions: SOURCE_EXTENSIONS }).files;
  const changes = [];
  for (const filePath of files) {
    const original = readText(filePath);
    if (!original) continue;
    let updated = original;
    updated = updated.replace(/from\s*(['"])([^'"]*design-system-v2\/forms)\/[^'"]+\1/g, 'from $1$2$1');
    updated = updated.replace(/from\s*(['"])([^'"]*design-system-v2\/components\/screen)\/Screen\1/g, 'from $1$2$1');
    if (updated !== original) {
      fs.writeFileSync(filePath, updated, 'utf8');
      changes.push(relativeToRoot(rootDir, filePath));
    }
  }
  return changes;
}

function runSkillDesignSystemAudit(options = {}) {
  const rawArgs = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(rawArgs, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/ui-scan.skill.report.json',
    failOn: 'error',
  });
  ACTIVE_ROOT = rootDir;
  args.mode = String(args.extras.mode || 'report').toLowerCase();
  args.screensOnly = parseBoolean(args.extras['screens-only'], true);
  args.baseline = path.resolve(rootDir, typeof args.extras.baseline === 'string' ? args.extras.baseline : BASELINE_FILE);
  args.includeDesignSystemInternals = parseBoolean(args.extras['include-design-system-internals'], false);
  if ((args.dirs || []).some((dir) => /^design-system-v2(?:\/|$)/.test(String(dir)))) {
    args.includeDesignSystemInternals = args.includeDesignSystemInternals || (args.dirs.length === 1 || parseBoolean(args.extras['include-design-system-internals'], false));
  }

  if (args.help) {
    printUsage();
    return { exitCode: 0, help: true };
  }

  if (args.mode === 'fix') {
    const changes = runFix(rootDir, args.dirs);
    console.log(`[design-system-compat-auditor] safe fix mode applied ${changes.length} file change(s).`);
    changes.slice(0, 50).forEach((change) => console.log(`- ${change}`));
    return {
      exitCode: 0,
      help: false,
      changes,
    };
  }

  const ownership = parseOwnershipMap(rootDir);
  const sharedTemplates = parseTemplateExports(rootDir);
  const policy = normalizePolicy(parseUiAuditConfig(rootDir).raw || {});
  const featureDocs = loadFeatureDocs(rootDir, args.dirs);
  const fileScope = resolveAuditFiles(rootDir, args, { includeTests: args.includeTests, extensions: SOURCE_EXTENSIONS });
  args.changedFiles = fileScope.changedFiles;
  const files = fileScope.files.filter((filePath) => isUiBoundaryFile(relativeToRoot(ACTIVE_ROOT, filePath), {
    policy,
    screensOnly: args.screensOnly,
    includeDesignSystemInternals: args.includeDesignSystemInternals,
  }));

  const findings = [];
  for (const filePath of files) {
    const source = readText(filePath);
    if (!source) continue;
    const imports = parseImports(source);
    scanImports(filePath, source, imports, ownership, findings);
    scanShell(filePath, source, imports, featureDocs, findings);
    scanLiteralRules(filePath, source, policy, findings, args);
  }

  const deduped = dedupeFindings(findings);
  const baseline = loadBaseline(args.baseline);
  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'design-system-compat-auditor',
    title: 'Design System Compatibility Audit Report',
    output: args.output,
    options: args,
    findings: deduped,
    manualReviewQueue: deduped.filter((finding) => finding.severity === 'error' || ['low', 'medium'].includes(String(finding.confidence || '').toLowerCase())),
    notes: [
      `This repo uses design-system-v2 plus shared/templates as the real screen-system source of truth.`,
      `Canonical and wrapper decisions come from ${ownership.path}.`,
      `Shared template public surface comes from ${sharedTemplates.path}.`,
      `Policy allowlists come from .ui-audit-config.json, and baseline comparisons consume the real .ui-baseline.json format.`,
      `Use --include-design-system-internals only when you intentionally want to audit design-system-v2 implementation files in addition to app consumers.`,
    ],
    extraJson: {
      filesScanned: files.length,
      repoSummary: getRepoSummary(rootDir),
      ownershipMapPath: ownership.path,
      templateIndexPath: sharedTemplates.path,
      appliedPolicy: {
        ignoredDirs: policy.ignoredDirs,
        allowedSpacingValues: Array.from(policy.allowedSpacingValues),
        allowedRadiusValues: Array.from(policy.allowedRadiusValues),
        allowedZIndexValues: Array.from(policy.allowedZIndexValues),
        allowedNamedColors: Array.from(policy.allowedNamedColors),
        allowedTypography: {
          fontSize: Array.from(policy.allowedTypography.fontSize),
          lineHeight: Array.from(policy.allowedTypography.lineHeight),
          letterSpacing: Array.from(policy.allowedTypography.letterSpacing),
          fontWeight: Array.from(policy.allowedTypography.fontWeight),
        },
      },
      sharedTemplateNames: sharedTemplates.templateNames,
      baselineSource: baseline.path,
    },
  });

  const regressions = computeRegressions(written.payload, baseline);
  written.payload.regressions = regressions;
  fs.writeFileSync(written.jsonPath, `${JSON.stringify(written.payload, null, 2)}\n`, 'utf8');
  fs.writeFileSync(written.markdownPath, fs.readFileSync(written.markdownPath, 'utf8') + (regressions.length > 0 ? `\n## Regressions\n\n${regressions.slice(0, 30).map((entry) => `- ${entry.type}:${entry.key} +${entry.delta} (baseline ${entry.baseline} -> current ${entry.current})`).join('\n')}\n` : '\n'), 'utf8');

  if (args.mode === 'baseline') {
    writeBaselineFromPayload(written.payload, args.baseline);
    console.log(`[design-system-compat-auditor] wrote baseline ${relativeToRoot(rootDir, args.baseline)}`);
  }

  printSummary('design-system-compat-auditor', written.payload);
  if (regressions.length > 0) {
    console.log(`[design-system-compat-auditor] Regressions: ${regressions.length}`);
    regressions.slice(0, 20).forEach((entry) => console.log(`- ${entry.type}:${entry.key} +${entry.delta}`));
  }
  console.log(`[design-system-compat-auditor] JSON: ${relativeToRoot(rootDir, written.jsonPath)}`);
  console.log(`[design-system-compat-auditor] Markdown: ${relativeToRoot(rootDir, written.markdownPath)}`);
  console.log(`[design-system-compat-auditor] SARIF: ${relativeToRoot(rootDir, written.sarifPath)}`);

  const shouldFail = written.shouldExitWithFailure || ((args.mode === 'gate' || String(args.failOn).toLowerCase() === 'regression') && regressions.length > 0);
  return {
    ...written.payload,
    regressions,
    exitCode: shouldFail ? 2 : 0,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
    help: false,
  };
}

function main() {
  const result = runSkillDesignSystemAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runSkillDesignSystemAudit,
};

if (require.main === module) {
  main();
}
