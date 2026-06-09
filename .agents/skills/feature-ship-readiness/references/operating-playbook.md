# Feature Ship Readiness Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `auth/constants/featureRegistry.ts` — feature registration and metadata the readiness gate expects
2. Read `features/<feature>/SCREEN_MIGRATION.md` — UI migration evidence if the feature ships user-facing screens
3. Read `database/schema.ts` — shared schema registration needed for data-bearing features
4. Read `database/sync-rules/sync-rules.yaml` — sync evidence for local-first or replicated features
5. Read `__tests__/scripts/featureShipReadiness.test.js` — existing test contract for the readiness gate

## Repo hotspots to inspect first

- `features/<feature>/screens/**` — UI evidence that should trigger screen migration or accessibility follow-up
- `features/<feature>/services/**` — service and data-layer signals that select deep/security audits
- `features/<feature>/hooks/**` — stateful evidence that often expands the audit selection
- `__tests__/**` — test evidence the gate uses to decide confidence
- `database/**` — schema and sync indicators for data-bearing features

## Triage questions

- is this the first pass on a feature or patch that needs a go/no-go decision?
- does the repo evidence suggest only UI, only data, or a broader multi-domain change?
- should readiness produce a deterministic audit plan before Codex starts fixing code?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm the chosen audit subset matches the actual changed surfaces instead of over-auditing the whole feature
- confirm registry, schema, sync, tests, and migration-doc checks are based on real repo evidence paths
- confirm the final go/no-go reflects the post-fix state by rerunning readiness after child audits

## Boundaries and false-positive guards

- do not run every available audit when the changed-files scope clearly points to a smaller subset
- treat missing feature resolution as an invocation failure, not as a pass with no blockers
- when readiness recommends triage, keep the same changed-files scope so results stay comparable across reruns

## Canonical command templates

### Feature-scoped

node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature=tasks --output=.tmp/readiness/tasks

### Patch-scoped rerun

node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature=tasks --run-audits --run-sync-audit --changed-files-file=.tmp/changed-files.txt --audit-work-dir=.tmp/readiness/tasks-audits --output=.tmp/readiness/tasks-patch

### Advanced or escalation

node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature-dir=features/tasks --run-sync-audit --output=.tmp/readiness/tasks-sync-first

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/feature-ship-readiness/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#feature-ship-readiness`
