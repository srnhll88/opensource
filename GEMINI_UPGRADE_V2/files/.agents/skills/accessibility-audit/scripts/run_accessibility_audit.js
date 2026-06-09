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
const DEFAULT_DIRS = ['features', 'auth', 'games', 'notifications', 'shared'];
const JSX_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);
const RULE_CATALOG = [
  'A11Y-INTERACT-001',
  'A11Y-INTERACT-002',
  'A11Y-INTERACT-003',
  'A11Y-INTERACT-004',
  'A11Y-TOUCH-001',
  'A11Y-IMAGE-001',
  'A11Y-FORM-001',
  'A11Y-STATUS-001',
  'A11Y-MODAL-001',
  'A11Y-TEXT-001',
  'A11Y-TEXT-002',
  'A11Y-TEXT-003',
];

function printUsage() {
  console.log('Usage: node .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js [--feature=<name>|--dirs=<csv>] [--output=<path>] [--fail-on=none|warn|error] [--include-tests] [--changed-files=<csv>] [--changed-files-file=<path>] [--suppressions=<path>] [--strict-suppressions[=true|false]] [--suppression-ledger-out=<path>] [--emit-fix-plan[=<path>]] [--root=<repo-root>]');
}

function addFinding(findings, source, filePath, match, finding) {
  findings.push({
    ruleId: finding.ruleId,
    severity: finding.severity,
    category: finding.category,
    file: relativeToRoot(ACTIVE_ROOT, filePath),
    line: lineOfIndex(source, match.index),
    message: finding.message,
    evidence: String(match[0] || '').slice(0, 240),
    confidence: finding.confidence || 'medium',
    remediation: finding.remediation,
    fix: finding.fix || null,
  });
}

function scanFile(filePath, findings) {
  const source = readText(filePath);
  if (!source) return;

  const usesDesignSystemButton = /from\s+['"][^'"]*design-system-v2\/components\/Button['"]/.test(source);
  const usesDesignSystemIconButton = /from\s+['"][^'"]*design-system-v2\/components\/IconButton['"]/.test(source);
  const usesDesignSystemPressable = /from\s+['"][^'"]*design-system-v2\/components\/Pressable['"]/.test(source);

  if ((/IconButton|<FAB\b/g.test(source)) && !usesDesignSystemIconButton) {
    const regex = /<(IconButton|FAB)\b(?![\s\S]{0,220}?accessibilityLabel=)[\s\S]{0,260}?>/g;
    let match;
    while ((match = regex.exec(source)) !== null) {
      addFinding(findings, source, filePath, match, {
        ruleId: 'A11Y-INTERACT-001',
        severity: 'warn',
        category: 'interactive-label',
        message: `${match[1]} appears without accessibilityLabel.`,
        remediation: 'Add a concise accessibilityLabel that describes the action or state.',
      });
    }
  }

  const pressableRegex = /<(Pressable|TouchableOpacity|TouchableHighlight|TouchableWithoutFeedback|Button)\b[\s\S]{0,360}?>/g;
  let pressableMatch;
  while ((pressableMatch = pressableRegex.exec(source)) !== null) {
    const snippet = source.slice(pressableMatch.index, Math.min(source.length, pressableMatch.index + 420));
    const componentName = pressableMatch[1];
    if (!/onPress=/.test(snippet)) {
      continue;
    }
    const isDesignSystemDefaultRoleControl =
      (componentName === 'Button' && usesDesignSystemButton) ||
      (componentName === 'Pressable' && usesDesignSystemPressable);
    if (!/accessibilityRole=/.test(snippet)) {
      if (!isDesignSystemDefaultRoleControl) {
        addFinding(findings, source, filePath, pressableMatch, {
          ruleId: 'A11Y-INTERACT-002',
          severity: 'warn',
          category: 'interactive-role',
          message: 'Interactive control with onPress appears without accessibilityRole.',
          remediation: 'Add accessibilityRole such as button, link, switch, or checkbox.',
        });
      }
    }
    if (/disabled\s*=\s*{?true}?/.test(snippet) && !/accessibilityState\s*=\s*{[^}]*disabled\s*:\s*true/.test(snippet)) {
      addFinding(findings, source, filePath, pressableMatch, {
        ruleId: 'A11Y-INTERACT-004',
        severity: 'warn',
        category: 'disabled-state',
        message: 'Disabled interactive control appears without accessibilityState.disabled.',
        remediation: 'Mirror disabled state with accessibilityState={{ disabled: true }}.',
      });
    }
    if (/accessibilityElementsHidden\s*=\s*{?true}?/.test(snippet) || /importantForAccessibility\s*=\s*["'`]no-hide-descendants["'`]/.test(snippet)) {
      addFinding(findings, source, filePath, pressableMatch, {
        ruleId: 'A11Y-INTERACT-003',
        severity: 'error',
        category: 'interactive-hidden',
        message: 'Interactive control is hidden from accessibility APIs.',
        remediation: 'Do not hide actionable controls from assistive technology unless they are purely decorative duplicates.',
      });
    }
    const sizeMatch = snippet.match(/(?:width|height)\s*:\s*(\d+)/g);
    if (sizeMatch) {
      const dims = sizeMatch.map((part) => Number(part.split(':')[1].trim())).filter(Number.isFinite);
      if (dims.some((value) => value > 0 && value < 44)) {
        addFinding(findings, source, filePath, pressableMatch, {
          ruleId: 'A11Y-TOUCH-001',
          severity: 'warn',
          category: 'touch-target',
          message: 'Interactive control appears to define a touch target smaller than 44px.',
          remediation: 'Increase hit target size or wrap the control with a larger accessible touch surface.',
        });
      }
    }
  }

  const imageRegex = /<(Image|ExpoImage|FastImage|Avatar)\b(?![\s\S]{0,220}?(?:accessibilityLabel|accessibilityIgnoresInvertColors|accessible=\{false\}|importantForAccessibility=["'`]no["'`]))[\s\S]{0,260}?>/g;
  let imageMatch;
  while ((imageMatch = imageRegex.exec(source)) !== null) {
    addFinding(findings, source, filePath, imageMatch, {
      ruleId: 'A11Y-IMAGE-001',
      severity: 'warn',
      category: 'image-metadata',
      message: `${imageMatch[1]} appears without explicit accessibility metadata.`,
      remediation: 'Provide accessibilityLabel for meaningful images or mark decorative images as inaccessible.',
    });
  }

  const inputRegex = /<(TextInput|FormInput|FormTextArea|FormSelect|Select|Picker)\b(?![\s\S]{0,220}?(?:label=|accessibilityLabel=|aria-label=))[\s\S]{0,260}?>/g;
  let inputMatch;
  while ((inputMatch = inputRegex.exec(source)) !== null) {
    addFinding(findings, source, filePath, inputMatch, {
      ruleId: 'A11Y-FORM-001',
      severity: 'warn',
      category: 'form-label',
      message: `${inputMatch[1]} appears without explicit label metadata.`,
      remediation: 'Add label or accessibilityLabel so assistive technology can describe the control.',
    });
  }

  const spinnerRegex = /<ActivityIndicator\b(?![\s\S]{0,200}?(?:accessibilityLabel|accessibilityRole))[\s\S]{0,220}?>/g;
  let spinnerMatch;
  while ((spinnerMatch = spinnerRegex.exec(source)) !== null) {
    addFinding(findings, source, filePath, spinnerMatch, {
      ruleId: 'A11Y-STATUS-001',
      severity: 'warn',
      category: 'loading-state',
      message: 'ActivityIndicator appears without assistive-tech label or role.',
      remediation: 'Add accessibilityRole="progressbar" or an accessibilityLabel that explains loading state.',
    });
  }

  const modalRegex = /<Modal\b(?![\s\S]{0,260}?onRequestClose=)[\s\S]{0,320}?>/g;
  let modalMatch;
  while ((modalMatch = modalRegex.exec(source)) !== null) {
    addFinding(findings, source, filePath, modalMatch, {
      ruleId: 'A11Y-MODAL-001',
      severity: 'error',
      category: 'modal-dismissal',
      message: 'Modal appears without onRequestClose.',
      remediation: 'Provide onRequestClose so Android and assistive users can dismiss the modal.',
    });
  }

  const tinyTextRegex = /fontSize\s*:\s*(\d{1,2})/g;
  let tinyTextMatch;
  while ((tinyTextMatch = tinyTextRegex.exec(source)) !== null) {
    const value = Number(tinyTextMatch[1]);
    if (value > 0 && value < 12) {
      addFinding(findings, source, filePath, tinyTextMatch, {
        ruleId: 'A11Y-TEXT-001',
        severity: 'warn',
        category: 'text-readability',
        message: `Very small text size detected (${value}).`,
        remediation: 'Raise fontSize or move to a tokenized typography scale with better readability.',
      });
    }
  }

  const scalingOffRegex = /allowFontScaling\s*=\s*{?false}?/g;
  let scalingOffMatch;
  while ((scalingOffMatch = scalingOffRegex.exec(source)) !== null) {
    addFinding(findings, source, filePath, scalingOffMatch, {
      ruleId: 'A11Y-TEXT-002',
      severity: 'warn',
      category: 'dynamic-type',
      message: 'allowFontScaling={false} detected.',
      remediation: 'Allow font scaling unless the UI has an explicitly reviewed accessibility exception.',
    });
  }

  const maxFontRegex = /maxFontSizeMultiplier\s*=\s*{?(\d+(?:\.\d+)?)?}?/g;
  let maxFontMatch;
  while ((maxFontMatch = maxFontRegex.exec(source)) !== null) {
    const value = Number(maxFontMatch[1]);
    if (Number.isFinite(value) && value <= 1) {
      addFinding(findings, source, filePath, maxFontMatch, {
        ruleId: 'A11Y-TEXT-003',
        severity: 'warn',
        category: 'dynamic-type',
        message: `maxFontSizeMultiplier is restricted to ${value}.`,
        remediation: 'Allow larger dynamic type unless product has an explicit, reviewed exception.',
      });
    }
  }
}

function runSkillAccessibilityAudit(options = {}) {
    const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/accessibility-audit.skill.json',
    failOn: 'none',
  });

  ACTIVE_ROOT = rootDir;

  if (args.help) {
    printUsage();
    return { exitCode: 0, help: true };
  }

  const fileScope = resolveAuditFiles(rootDir, args, { includeTests: args.includeTests, extensions: JSX_EXTENSIONS });
  const files = fileScope.files;
  args.changedFiles = fileScope.changedFiles;
  const findings = [];
  files.forEach((filePath) => scanFile(filePath, findings));
  const manualReviewQueue = findings.filter((finding) => finding.severity === 'error' || finding.confidence !== 'high');

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'accessibility-audit',
    title: 'Accessibility Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue,
    notes: [
      'This audit is static and does not replace manual screen-reader, keyboard, and focus-order validation.',
      'Use the checklist in references/checklist.md after fixing blocker findings.',
      'Use --changed-files or --changed-files-file to keep the audit scoped to the patch set under review.',
    ],
    extraJson: { filesScanned: files.length },
  });

  printSummary('accessibility-audit', written.payload);
  console.log(`[accessibility-audit] JSON: ${relativeToRoot(rootDir, written.jsonPath)}`);
  console.log(`[accessibility-audit] Markdown: ${relativeToRoot(rootDir, written.markdownPath)}`);
  console.log(`[accessibility-audit] SARIF: ${relativeToRoot(rootDir, written.sarifPath)}`);

  return {
    ...written.payload,
    report: {
      ...written.payload,
      violations: written.payload.findings,
      ruleCatalog: RULE_CATALOG.map((id) => ({ id })),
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
  const result = runSkillAccessibilityAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runSkillAccessibilityAudit,
};

if (require.main === module) {
  main();
}
