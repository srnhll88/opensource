# Accessibility Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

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

## Triage questions

- did the patch introduce or replace interactive surfaces such as icon-only buttons, chips, toggles, segmented controls, or sheets?
- did a DSv2 or shared-template migration move semantics into wrappers that the patch may have bypassed?
- does the report point at user-visible screens that also need design-system or testing follow-up?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm keyboard and screen-reader focus order still makes sense when a screen opens, when a modal opens, and when it closes
- confirm interactive icons, pressables, and disabled controls announce a useful label, role, and state
- confirm dense cards, headers, counters, and dashboards still tolerate font scaling after the patch

## Boundaries and false-positive guards

- do not require an explicit accessibilityRole when the canonical DSv2 wrapper already injects the right role
- treat decorative images as acceptable only when they are explicitly hidden from assistive technology
- prefer changed-files scope for reruns so untouched historical screens do not drown the current patch

## Canonical command templates

### Feature-scoped

node .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js --feature=tasks --output=.tmp/accessibility/tasks.json

### Patch-scoped rerun

node .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js --dirs=features/tasks,shared --changed-files-file=.tmp/changed-files.txt --output=.tmp/accessibility/tasks-patch.json --emit-fix-plan

### Advanced or escalation

node .agents/skills/accessibility-audit/scripts/run_accessibility_audit.js --feature=tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/accessibility/tasks-suppressions.json --output=.tmp/accessibility/tasks-governed.json

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/accessibility-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#accessibility-audit`
