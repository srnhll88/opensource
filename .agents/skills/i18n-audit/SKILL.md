---
name: i18n-audit
description: audit feature and shared code for hardcoded copy, missing translation keys, locale parity drift, and date or time formatting mistakes. use when ui text changes, locale files move, or translation regressions are suspected.
---

# i18n Audit

## Mission

Static scanner for translation-key hygiene, hardcoded strings, locale parity, and date/time formatting drift.

## Use this skill when

- a patch changes visible copy, alerts, notifications, or empty states
- locale files under localization/translations/** changed
- release QA found untranslated strings or locale-specific formatting mistakes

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

## Investigation flow

1. Resolve the smallest feature, directory, or changed-files scope that still represents the current patch.
2. Read the repo artifacts listed above before trusting the skill output.
3. Run the feature-scoped command for discovery, then rerun the patch-scoped command once the fix surface is smaller.
4. Preserve `--root`, `--changed-files`, and `--changed-files-file` on reruns whenever the skill supports them so outputs stay comparable.
5. Chain into the listed follow-up skills when the report shows the root cause is in another domain.

## Standard command paths

All executable commands can also be launched from outside the repo cwd with `--root=/path/to/repo` or `--root /path/to/repo`.

### Feature-scoped run

```bash
node .agents/skills/i18n-audit/scripts/run_i18n_audit.js --feature=tasks --output=.tmp/i18n/tasks.json
```

### Patch-scoped rerun

```bash
node .agents/skills/i18n-audit/scripts/run_i18n_audit.js --dirs=features/tasks,localization --changed-files-file=.tmp/changed-files.txt --output=.tmp/i18n/tasks-patch.json --date-time-strict=true
```

### Advanced or escalation path

```bash
node .agents/skills/i18n-audit/scripts/run_i18n_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/i18n/tasks-suppressions.json --output=.tmp/i18n/tasks-governed.json
```

## Inputs this skill expects

- feature UI files and any shared formatting helpers the patch touched
- translation resources under localization/translations/**
- optional suppression ledger for governed exceptions

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- optional fix-plan JSON when a safe translation hygiene edit is available
- optional suppression ledger JSON for governed debt tracking

- Primary entrypoint: `.agents/skills/i18n-audit/scripts/run_i18n_audit.js`

## Repo-specific triage questions

- did the patch add new copy, alerts, empty states, or formatting-sensitive UI?
- did it touch translation catalogs or feature-local i18n helpers?
- should missing translations trigger testing and readiness follow-up before merge?

## Manual verification after fixes

- confirm the patch uses translation hooks or catalog keys instead of hard-coded copy on user-visible surfaces
- confirm dates, times, numbers, units, and pluralization still use repo formatting helpers after the change
- confirm locale-specific regressions are handed off to testing or readiness when the patch lacks coverage

## Boundaries and false-positive guards

- do not flag internal debug strings or developer-only logs as ship-blocking translation debt
- prefer changed-files scope for copy-heavy reruns so historical untranslated strings do not swamp the patch review
- treat locale formatting helpers as authoritative before inventing feature-local formatting rules

## Follow-up skill chain

- `accessibility-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

Use `references/skill-contract.json` when Codex or wrappers need machine-readable metadata. Use `references/operating-playbook.md` when a human or agent needs the repo-aware read order and manual verification checklist.

## References

- `references/checklist.md`
- `references/rules.md`
- `references/rule-catalog.json`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
