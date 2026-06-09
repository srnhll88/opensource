# i18n Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `localization/config.ts` — base localization configuration and supported locales
2. Read `localization/formatters.ts` — canonical date, number, and locale formatting helpers
3. Read `localization/hooks/useLocalization.ts` — hook-level locale plumbing used by features
4. Read `localization/translations/en/` — English baseline catalog
5. Read `localization/translations/tr/` — Turkish catalog used alongside English in this snapshot

## Repo hotspots to inspect first

- `features/<feature>/screens/**` — user-visible copy changes on screens and empty states
- `features/<feature>/components/**` — labels, buttons, banners, alerts, and cards
- `features/<feature>/utils/*I18n.ts` — feature-local translation or formatting helpers
- `notifications/utils/LocalizedNotifications.ts` — notification copy and scheduling text that must localize correctly
- `localization/translations/**` — catalog keys and per-locale drift

## Triage questions

- did the patch add new copy, alerts, empty states, or formatting-sensitive UI?
- did it touch translation catalogs or feature-local i18n helpers?
- should missing translations trigger testing and readiness follow-up before merge?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm the patch uses translation hooks or catalog keys instead of hard-coded copy on user-visible surfaces
- confirm dates, times, numbers, units, and pluralization still use repo formatting helpers after the change
- confirm locale-specific regressions are handed off to testing or readiness when the patch lacks coverage

## Boundaries and false-positive guards

- do not flag internal debug strings or developer-only logs as ship-blocking translation debt
- prefer changed-files scope for copy-heavy reruns so historical untranslated strings do not swamp the patch review
- treat locale formatting helpers as authoritative before inventing feature-local formatting rules

## Canonical command templates

### Feature-scoped

node .agents/skills/i18n-audit/scripts/run_i18n_audit.js --feature=tasks --output=.tmp/i18n/tasks.json

### Patch-scoped rerun

node .agents/skills/i18n-audit/scripts/run_i18n_audit.js --dirs=features/tasks,localization --changed-files-file=.tmp/changed-files.txt --output=.tmp/i18n/tasks-patch.json --date-time-strict=true

### Advanced or escalation

node .agents/skills/i18n-audit/scripts/run_i18n_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/i18n/tasks-suppressions.json --output=.tmp/i18n/tasks-governed.json

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/i18n-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#i18n-audit`
