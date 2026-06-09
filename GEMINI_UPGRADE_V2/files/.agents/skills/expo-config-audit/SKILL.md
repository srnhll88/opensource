---
name: expo-config-audit
description: audit expo config files (app.json, app.config.*, eas.json) for missing permission descriptions, misconfigured updates, deep-link schema inconsistencies, and architecture flags. Use when modifying native permissions, updates, schemes, or building/releasing the app.
---

# Expo Config Audit

## Mission

Static Expo and native configuration scanner for app config, EAS configuration, permissions, and schemes.

## Use this skill when

- a patch changes `app.json`, `eas.json`, or native app configuration
- native iOS/Android permissions or app schemes are added/modified
- EAS update profiles or runtime versions are updated

## Read first in this repo

1. Read `app.json` — the primary configuration file for Expo SDK
2. Read `eas.json` — EAS build and submit configuration

## Repo hotspots to inspect first

- `app.json` — primary application config
- `eas.json` — EAS config profiles
- `App.js` — root entrypoint
- `features/tasks/screens/**` — feature screens

## Investigation flow

1. Scan `app.json` and `eas.json` for validation rules.
2. Confirm permission description strings exist for iOS in `app.json` if any permission plugins are used.
3. Check updates configurations.

## Standard command paths

### Feature-scoped run

```bash
node .agents/skills/expo-config-audit/scripts/run_expo_config_audit.js --output=.tmp/expo-config/report.json
```

### Patch-scoped run

```bash
node .agents/skills/expo-config-audit/scripts/run_expo_config_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/expo-config/report-patch.json
```

## Inputs this skill expects

- `app.json` / `app.config.js` / `app.config.ts`
- `eas.json`

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- Primary entrypoint: `.agents/skills/expo-config-audit/scripts/run_expo_config_audit.js`

## Repo-specific triage questions

- are all iOS permission keys populated with descriptive message strings explaining why the app needs them?
- does the runtime version match between build profiles in `eas.json` and Expo client expectations?
- is the app scheme matching deep link redirect expectations in Supabase and native config?

## Manual verification after fixes

- run `npx expo prebuild --clean` to confirm native config generation completes without errors
- verify native build profiles locally with EAS CLI
- verify deep link routing schemes resolve on mock devices

## Boundaries and false-positive guards

- ignore development-only or simulation-only build profile drift if it is marked as acceptable test debt
- do not require permission keys for platforms not targeted (e.g. if android-only or ios-only exclusions apply)

## Follow-up skill chain

- `dependency-health-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

Use `references/skill-contract.json` for machine-readable metadata and `references/operating-playbook.md` for human operating guidelines.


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

## References

- `references/checklist.md`
- `references/rules.md`
- `references/rule-catalog.json`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
