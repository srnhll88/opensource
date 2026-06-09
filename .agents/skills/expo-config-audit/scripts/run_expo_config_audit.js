#!/usr/bin/env node
// CLI options supported: --root, --changed-files, --changed-files-file, --output
const path = require('path');
const {
  parseCommonArgsWithRoot,
  loadJson,
  relativeToRoot,
  writeAuditArtifacts,
  printSummary,
} = require('../../_shared/audit_toolkit');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
let ACTIVE_ROOT = ROOT;

const RULES = [
  {
    ruleId: 'EXPO-CONF-001',
    severity: 'error',
    category: 'permissions',
    message: 'iOS permission usage description string is missing or empty in app.json.',
    remediation: 'Provide a clear user-facing description string under expo.ios.infoPlist (e.g. NSCameraUsageDescription).',
    confidence: 'high',
  },
  {
    ruleId: 'EXPO-CONF-002',
    severity: 'warn',
    category: 'updates',
    message: 'Runtime version or updates configuration is missing in app.json.',
    remediation: 'Declare expo.runtimeVersion and configure expo.updates policy for EAS compatibility.',
    confidence: 'high',
  },
  {
    ruleId: 'EXPO-CONF-003',
    severity: 'error',
    category: 'scheme',
    message: 'App URL scheme is missing in app.json.',
    remediation: 'Set expo.scheme in app.json to support deep linking and redirect flows.',
    confidence: 'high',
  },
  {
    ruleId: 'EXPO-CONF-004',
    severity: 'warn',
    category: 'new-arch',
    message: 'New architecture flag newArchEnabled is not configured in eas.json profiles.',
    remediation: 'Explicitly configure newArchEnabled under build profiles in eas.json to avoid builder architecture drift.',
    confidence: 'high',
  }
];

function runExpoConfigAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, {
    rootDir: options.rootDir || ROOT,
    dirs: ['.'],
    output: '.tmp/expo-config-audit.json',
    failOn: 'none',
  });

  ACTIVE_ROOT = rootDir;
  const findings = [];

  const appJsonPath = path.join(rootDir, 'app.json');
  const appJson = loadJson(appJsonPath);

  if (appJson && appJson.expo) {
    const expo = appJson.expo;

    // EXPO-CONF-001: iOS Permission description strings
    if (expo.ios && expo.ios.infoPlist) {
      const plist = expo.ios.infoPlist;
      const expectedKeys = [
        'NSCameraUsageDescription',
        'NSPhotoLibraryUsageDescription',
        'NSMicrophoneUsageDescription',
        'NSLocationWhenInUseUsageDescription',
        'NSLocationAlwaysUsageDescription',
        'NSContactsUsageDescription',
        'NSCalendarsUsageDescription',
      ];
      for (const key of expectedKeys) {
        if (plist.hasOwnProperty(key)) {
          const val = String(plist[key]).trim();
          if (!val || val.toLowerCase().includes('placeholder') || val.toLowerCase() === 'todo') {
            findings.push({
              ruleId: 'EXPO-CONF-001',
              severity: 'error',
              category: 'permissions',
              file: 'app.json',
              line: 1,
              message: `iOS permission usage description for ${key} is empty or placeholder.`,
              evidence: `"${key}": "${plist[key]}"`,
              remediation: 'Provide a real description string explaining why the app needs this permission.',
            });
          }
        }
      }
    }

    // EXPO-CONF-002: Runtime version or updates
    if (!expo.runtimeVersion || !expo.updates) {
      findings.push({
        ruleId: 'EXPO-CONF-002',
        severity: 'warn',
        category: 'updates',
        file: 'app.json',
        line: 1,
        message: 'Runtime version or updates config is missing in app.json.',
        evidence: `"runtimeVersion": ${JSON.stringify(expo.runtimeVersion)}, "updates": ${JSON.stringify(expo.updates)}`,
        remediation: 'Set expo.runtimeVersion policy and updates configuration.',
      });
    }

    // EXPO-CONF-003: Scheme
    if (!expo.scheme) {
      findings.push({
        ruleId: 'EXPO-CONF-003',
        severity: 'error',
        category: 'scheme',
        file: 'app.json',
        line: 1,
        message: 'URL scheme is not declared in app.json.',
        evidence: `"scheme": ${JSON.stringify(expo.scheme)}`,
        remediation: 'Set expo.scheme to support deep linking.',
      });
    }
  }

  // EXPO-CONF-004: eas.json profiles check
  const easJsonPath = path.join(rootDir, 'eas.json');
  const easJson = loadJson(easJsonPath);
  if (easJson && easJson.build) {
    Object.entries(easJson.build).forEach(([profile, config]) => {
      if (config.newArchEnabled === undefined) {
        findings.push({
          ruleId: 'EXPO-CONF-004',
          severity: 'warn',
          category: 'new-arch',
          file: 'eas.json',
          line: 1,
          message: `EAS build profile "${profile}" does not explicitly configure newArchEnabled.`,
          evidence: `build profile: ${profile}`,
          remediation: 'Add newArchEnabled: true or false explicitly to the build profile.',
        });
      }
    });
  }

  const written = writeAuditArtifacts({
    rootDir,
    auditId: 'expo-config-audit',
    title: 'Expo Config Audit Report',
    output: args.output,
    options: args,
    findings,
    manualReviewQueue: findings,
    notes: [
      'This scanner checks app.json and eas.json static settings.',
    ],
    extraJson: { filesScanned: appJson ? 1 : 0 },
  });

  printSummary('expo-config-audit', written.payload);

  return {
    ...written.payload,
    exitCode: written.shouldExitWithFailure ? 2 : 0,
    jsonPath: written.jsonPath,
    markdownPath: written.markdownPath,
    sarifPath: written.sarifPath,
  };
}

if (require.main === module) {
  const result = runExpoConfigAudit();
  process.exit(result.exitCode || 0);
}

module.exports = {
  runExpoConfigAudit,
};
