---
name: feature-ship-readiness
description: check feature wiring, registry presence, schema and sync signals, test coverage expectations, and the minimum audit set required before merge. use first in a feature review to decide which deeper skills must run and what blockers remain.
---

# Feature Ship Readiness

## Mission

Front-door readiness gate that decides what to run next and what is still missing before merge.

## Use this skill when

- a feature branch needs a first-pass merge assessment
- Codex must decide which deeper audits to run instead of guessing
- a patch changes screens, services, schema, or tests and you need one review entrypoint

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
node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature=tasks --output=.tmp/readiness/tasks
```

### Patch-scoped rerun

```bash
node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature=tasks --run-audits --run-sync-audit --changed-files-file=.tmp/changed-files.txt --audit-work-dir=.tmp/readiness/tasks-audits --output=.tmp/readiness/tasks-patch
```

### Advanced or escalation path

```bash
node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js --feature-dir=features/tasks --run-sync-audit --output=.tmp/readiness/tasks-sync-first
```

## Inputs this skill expects

- feature directory and any patch-scoped changed-files list
- feature registry, tests, screen migration doc, schema, and sync rule evidence
- optional audit work dir for colocated nested artifacts

## Output contract

- JSON and Markdown readiness reports with reportVersion, skillId, suiteContractVersion, meta.featureSource, and artifactPaths metadata
- recommendedCommands and nextActions for deterministic follow-up
- nested triage and parity artifacts when run-audits or run-sync-audit are enabled

- Primary entrypoint: `.agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js`

## Repo-specific triage questions

- is this the first pass on a feature or patch that needs a go/no-go decision?
- does the repo evidence suggest only UI, only data, or a broader multi-domain change?
- should readiness produce a deterministic audit plan before Codex starts fixing code?

## Manual verification after fixes

- confirm the chosen audit subset matches the actual changed surfaces instead of over-auditing the whole feature
- confirm registry, schema, sync, tests, and migration-doc checks are based on real repo evidence paths
- confirm the final go/no-go reflects the post-fix state by rerunning readiness after child audits

## Boundaries and false-positive guards

- do not run every available audit when the changed-files scope clearly points to a smaller subset
- treat missing feature resolution as an invocation failure, not as a pass with no blockers
- when readiness recommends triage, keep the same changed-files scope so results stay comparable across reruns

## Follow-up skill chain

- `audit-triage-orchestrator`
- `feature-security-audit`
- `screen-system-migrator`

Use `references/skill-contract.json` when Codex or wrappers need machine-readable metadata. Use `references/operating-playbook.md` when a human or agent needs the repo-aware read order and manual verification checklist.

## References

- `references/checklist.md`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
