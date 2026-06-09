# Expo Config Audit

This skill provides automated static scanning of your Expo/native configuration files (`app.json`, `eas.json`) to detect common mistakes before native builds are executed.

## Key Checks

- **A11y/Native Permissions (`EXPO-CONF-001`)**: Ensures that every iOS permission configuration has a corresponding user-facing description string (e.g., camera permission needs camera description message).
- **Runtime Version Gaps (`EXPO-CONF-002`)**: Verifies updates configuration and EAS build profile runtime versions.
- **Deep-linking Scheme (`EXPO-CONF-003`)**: Checks that the app's URL schemes are correctly configured and consistent.
- **Architecture Setup (`EXPO-CONF-004`)**: Assures the modern New Architecture flag `newArchEnabled` is explicitly configured.

## Usage

Run the auditor via Node CLI:

```bash
node .agents/skills/expo-config-audit/scripts/run_expo_config_audit.js --output=.tmp/expo-config/report.json
```

## Companions

- `references/skill-contract.json`
- `references/operating-playbook.md`

## CLI Options and Suppressions

This skill supports the following CLI options:
- `--root`: Specify the root folder of the project to audit.
- `--changed-files`: CSV list of changed files for patch-scoped audits.
- `--changed-files-file`: Path to a file containing a list of changed files.
- `--suppressions`: Path to a JSON file containing governed suppressions ledger.
- `--strict-suppressions`: Set to true to enforce strict suppressions matching.

Companions:
- Machine-readable contract: [skill-contract.json](references/skill-contract.json)
- Human operating playbook: [operating-playbook.md](references/operating-playbook.md)
