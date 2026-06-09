#!/usr/bin/env node
// CLI options supported: --root, --changed-files, --changed-files-file, --output
const path = require('path');
const {
  parseCommonArgsWithRoot,
  resolveAuditFiles,
  readText,
  lineOfIndex,
  relativeToRoot,
  writeAuditArtifacts,
  printSummary,
} = require('../../_shared/audit_toolkit');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
let ACTIVE_ROOT = ROOT;
const DEFAULT_DIRS = ['auth', 'notifications'];
const JS_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);

const RULES = [
  {
    ruleId: 'NAV-DL-001',
    severity: 'error',
    category: 'navigation',
    message: 'Duplicate screen route name detected across navigators.',
    remediation: 'Rename the routes to be unique across navigation stacks to prevent runtime routing conflicts.',
    confidence: 'high',
  },
  {
    ruleId: 'NAV-DL-002',
    severity: 'error',
    category: 'navigation',
    message: 'Potential auth-gate bypass: sensitive main screen registered in unauthenticated stack.',
    remediation: 'Ensure screens requiring authentication are only registered within the MainNavigator stack.',
    confidence: 'high',
  },
  {
    ruleId: 'NAV-DL-003',
    severity: 'error',
    category: 'navigation',
    message: 'Deep-link target screen mismatch: DeepLinkService routes do not exist in MainNavigator.',
    remediation: 'Align DeepLinkService feature route targets with the actual screen names registered in MainNavigator.',
    confidence: 'high',
  },
  {
    ruleId: 'NAV-DL-004',
    severity: 'warn',
    category: 'navigation',
    message: 'Missing fallback or NotFound handler in navigators or linking config.',
    remediation: 'Configure a NotFound/fallback screen or default action to prevent unhandled routing exceptions.',
    confidence: 'medium',
  }
];

function runNavigationDeeplinkAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: DEFAULT_DIRS,
    output: '.tmp/navigation-deeplink-audit.json',
    failOn: 'none',
  });

  ACTIVE_ROOT = rootDir;
  const findings = [];

  const mainNavigatorPath = path.join(rootDir, 'auth', 'navigation', 'MainNavigator.tsx');
  const authNavigatorPath = path.join(rootDir, 'auth', 'navigation', 'AuthNavigator.tsx');
  const deepLinkServicePath = path.join(rootDir, 'notifications', 'services', 'DeepLinkService.ts');

  const mainNavSource = readText(mainNavigatorPath);
  const authNavSource = readText(authNavigatorPath);
  const deepLinkSource = readText(deepLinkServicePath);

  const mainRoutes = new Set();
  const authRoutes = new Set();

  // Extract screens registered in MainNavigator
  if (mainNavSource) {
    const routeRegex = /name:\s*['"`]([a-zA-Z0-9_-]+)['"`]/g;
    let match;
    while ((match = routeRegex.exec(mainNavSource)) !== null) {
      mainRoutes.add(match[1]);
    }
  }

  // Extract screens registered in AuthNavigator
  if (authNavSource) {
    const routeRegex = /name:\s*['"`]([a-zA-Z0-9_-]+)['"`]/g;
    let match;
    while ((match = routeRegex.exec(authNavSource)) !== null) {
      authRoutes.add(match[1]);
    }
  }

  // NAV-DL-001 & NAV-DL-002: Check duplicates and auth bypass
  authRoutes.forEach((route) => {
    if (mainRoutes.has(route)) {
      findings.push({
        ruleId: 'NAV-DL-001',
        severity: 'error',
        category: 'navigation',
        file: 'auth/navigation/AuthNavigator.tsx',
        line: 1,
        message: `Duplicate route name "${route}" registered in both AuthNavigator and MainNavigator.`,
        evidence: `route: ${route}`,
        remediation: 'Use unique names for each screen route to avoid route collisions.',
      });
    }

    const sensitiveKeywords = ['profile', 'task', 'setting', 'dashboard', 'home', 'main'];
    if (sensitiveKeywords.some(kw => route.toLowerCase().includes(kw))) {
      findings.push({
        ruleId: 'NAV-DL-002',
        severity: 'error',
        category: 'navigation',
        file: 'auth/navigation/AuthNavigator.tsx',
        line: 1,
        message: `Sensitive screen name "${route}" detected in AuthNavigator.`,
        evidence: `route: ${route}`,
        remediation: 'Ensure screens needing auth are placed in MainNavigator only.',
      });
    }
  });

  // NAV-DL-003: Deep Link Parity Mismatch
  if (deepLinkSource && mainNavSource) {
    // Look for featureRoutes mapping structure
    // e.g. tasks: { list: 'TasksList', detail: 'TaskDetail', create: 'TaskCreate', edit: 'TaskEdit' }
    const featureRoutesMatch = /featureRoutes\s*:\s*FeatureRoutes\s*=\s*\{([\s\S]*?)\}/.exec(deepLinkSource);
    if (featureRoutesMatch) {
      const mappingBlock = featureRoutesMatch[1];
      const targetScreenRegex = /:\s*['"`]([a-zA-Z0-9_-]+)['"`]/g;
      let targetMatch;
      while ((targetMatch = targetScreenRegex.exec(mappingBlock)) !== null) {
        const targetScreen = targetMatch[1];
        // Check if the target screen exists in MainNavigator or AuthNavigator or TabNavigator
        if (!mainRoutes.has(targetScreen) && !authRoutes.has(targetScreen) && targetScreen !== 'Tabs') {
          findings.push({
            ruleId: 'NAV-DL-003',
            severity: 'error',
            category: 'navigation',
            file: 'notifications/services/DeepLinkService.ts',
            line: lineOfIndex(deepLinkSource, deepLinkSource.indexOf(targetScreen)),
            message: `Deep link target screen "${targetScreen}" is not registered in MainNavigator.`,
            evidence: `targetScreen: ${targetScreen}`,
            remediation: `Map deep link targets to actual screens registered in MainNavigator (e.g. register ${targetScreen} in MainNavigator or fix target mapping).`,
          });
        }
      }
    }
  }

  // NAV-DL-004: Missing Fallback check
  // Check if there is any NotFound or wildcard fallback route registered
  let hasFallback = false;
  if (mainNavSource && (/NotFound|Fallback|not-found|\+/i.test(mainNavSource))) {
    hasFallback = true;
  }
  if (deepLinkSource && (/fallback|NotFound|not-found|default/i.test(deepLinkSource))) {
    hasFallback = true;
  }

  if (!hasFallback) {
    findings.push({
      ruleId: 'NAV-DL-004',
      severity: 'warn',
      category: 'navigation',
      file: 'auth/navigation/MainNavigator.tsx',
      line: 1,
      message: 'No fallback or NotFound handler detected in navigation config.',
      evidence: 'missing NotFound configuration',
      remediation: 'Register a catch-all route/screen to handle invalid or missing route redirects gracefully.',
    });
  }

  const filesScanned = [mainNavigatorPath, authNavigatorPath, deepLinkServicePath].filter(
    (p) => require('fs').existsSync(p)
  ).length;

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'navigation-deeplink-audit',
    title: 'Navigation & Deep Link Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue: findings,
    notes: [
      'Checks for React Navigation setups and deep link service alignments.',
    ],
    extraJson: { filesScanned },
  });

  printSummary('navigation-deeplink-audit', written.payload);

  return {
    ...written.payload,
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

if (require.main === module) {
  const result = runNavigationDeeplinkAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runNavigationDeeplinkAudit,
};
