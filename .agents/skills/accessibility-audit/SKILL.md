---
name: accessibility-audit
description: audit react native ui scopes for accessibility regressions such as missing labels, roles, modal dismissal hooks, touch-target issues, and text scaling constraints. use when reviewing changed screens, components, or feature folders before merge, especially after ui refactors or design-system swaps.
---

# Accessibility Audit

## Mission

Static React Native accessibility scanner for screens, components, and DSv2 migrations.

## Use this skill when

- a patch changes screens, modals, forms, pressables, icons, or gesture-heavy UI
- a feature is moving to shared templates or DSv2 components
- a release review needs a deterministic a11y blocker list before manual VoiceOver/TalkBack QA

## Read first in this repo

1. Read `docs/DESIGN_SYSTEM.md` — global UI, UX, and design-system rules for the app snapshot
2. Read `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md` — canonical ownership for DSv2 imports and shell components
3. Read `design-system-v2/components/screen/SCREEN_COMPONENT_REFACTOR_SPEC.md` — template expectations for form, list, dashboard, and detail screens
4. Read `design-system-v2/accessibility/` — shared accessibility primitives such as FocusScope, LiveRegion, and SkipLink

## Repo hotspots to inspect first

- `features/<feature>/screens/**` — screen entrypoints where labels, focus order, and modal hooks usually regress
- `features/<feature>/components/**` — feature-local buttons, cards, filters, and touch targets
- `notifications/screens/**` — notification UI is user-facing and frequently accessibility-sensitive
- `design-system-v2/components/**` — shared Button, Pressable, Form, and Image wrappers used across the repo
- `design-system-v2/components/screen/**` — templated shells can hide inherited focus and semantics regressions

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
node .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js --feature=tasks --output=.tmp/accessibility/tasks.json
```

### Patch-scoped rerun

```bash
node .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js --dirs=features/tasks,shared --changed-files-file=.tmp/changed-files.txt --output=.tmp/accessibility/tasks-patch.json --emit-fix-plan
```

### Advanced or escalation path

```bash
node .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/accessibility/tasks-suppressions.json --output=.tmp/accessibility/tasks-governed.json
```

## Inputs this skill expects

- feature screen files under features/<feature>/**
- shared UI touched by the patch under shared/** and design-system-v2/**
- optional governed suppression ledger for accepted debt

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- optional fix-plan JSON when matching findings expose safe replacement metadata
- optional suppression ledger JSON when governed suppressions are enabled

- Primary entrypoint: `.agents/skills/accessibility-audit/scripts/run_accessibility_audit.js`

## Repo-specific triage questions

- did the patch introduce or replace interactive surfaces such as icon-only buttons, chips, toggles, segmented controls, or sheets?
- did a DSv2 or shared-template migration move semantics into wrappers that the patch may have bypassed?
- does the report point at user-visible screens that also need design-system or testing follow-up?

## Manual verification after fixes

- confirm keyboard and screen-reader focus order still makes sense when a screen opens, when a modal opens, and when it closes
- confirm interactive icons, pressables, and disabled controls announce a useful label, role, and state
- confirm dense cards, headers, counters, and dashboards still tolerate font scaling after the patch

## Boundaries and false-positive guards

- do not require an explicit accessibilityRole when the canonical DSv2 wrapper already injects the right role
- treat decorative images as acceptable only when they are explicitly hidden from assistive technology
- prefer changed-files scope for reruns so untouched historical screens do not drown the current patch

## Follow-up skill chain

- `design-system-compat-auditor`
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
