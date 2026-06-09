---
name: navigation-deeplink-audit
description: audit navigation setup, routing tables, and DeepLinkService configurations for unreachable routes, auth-gate bypass paths, and missing fallback routes. Use when modifying screen navigators, navigation hooks, or deep link mappings.
---

# Navigation & Deep Link Audit

## Mission

Static navigation and deep link scanner to ensure routing integrity, auth gates compliance, and link coverage.

## Use this skill when

- a patch changes navigators under `auth/navigation/` or routing maps
- a new screen is added to the navigation hierarchy
- deep linking routes are updated in `DeepLinkService.ts` or linking configuration

## Read first in this repo

1. Read `auth/navigation/RootNavigator.tsx` — primary navigator switching between Auth and Main
2. Read `notifications/services/DeepLinkService.ts` — deep linking coordinator

## Repo hotspots to inspect first

- `auth/navigation/RootNavigator.tsx` — top level layout switching auth/main
- `auth/navigation/MainNavigator.tsx` — main navigation list
- `auth/navigation/AuthNavigator.tsx` — authentication screens Stack
- `notifications/services/DeepLinkService.ts` — deep link parser and routing mappings

## Investigation flow

1. Inspect React Navigation files for duplicate screen registrations.
2. Verify that protected screens are not mistakenly placed in `AuthNavigator.tsx`.
3. Check `DeepLinkService.ts` to verify that deep-linked actions map to valid screens in `MainNavigator` or `TabNavigator`.
4. Check for presence of fallback or error route handlers.

## Standard command paths

### Feature-scoped run

```bash
node .agents/skills/navigation-deeplink-audit/scripts/run_navigation_deeplink_audit.js --output=.tmp/nav-deeplink/report.json
```

### Patch-scoped run

```bash
node .agents/skills/navigation-deeplink-audit/scripts/run_navigation_deeplink_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/nav-deeplink/report-patch.json
```

## Inputs this skill expects

- `auth/navigation/*.tsx` files
- `notifications/services/DeepLinkService.ts`

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- Primary entrypoint: `.agents/skills/navigation-deeplink-audit/scripts/run_navigation_deeplink_audit.js`

## Repo-specific triage questions

- are all screens registered in `MainNavigator.tsx` protected by the auth gate?
- do deep links defined in `DeepLinkService.ts` map to screens that actually exist?
- is there a default or fallback screen configured to catch unknown routes?

## Manual verification after fixes

- test deep linking triggers on simulators using URI schemes (`expo-local-first-starter://`)
- verify authentication redirects from deep links when the app is logged out

## Boundaries and false-positive guards

- ignore minor configuration drift in dev-only demo stack paths
- ignore route matching warnings if they target features not currently integrated in the active bundle

## Follow-up skill chain

- `observability-coverage-audit`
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
