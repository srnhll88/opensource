---
name: feature-deep-audit
description: audit one feature for architectural drift, persistence leaks, state-management hazards, and service-boundary problems that lighter scanners miss. use after targeted domain audits or whenever a feature has become large, stateful, or hard to reason about.
---

# Feature Deep Audit

## Mission

Feature-level structural audit for architecture, persistence, service boundaries, and risky complexity.

## Use this skill when

- a feature has accumulated services, hooks, stores, and local persistence logic
- readiness or triage indicates deep-audit is required for a data-bearing feature
- a feature refactor needs a structural review beyond domain-specific scanners

## Read first in this repo

1. Read `auth/constants/featureRegistry.ts` — feature registration and ownership metadata used by readiness flows
2. Read `features/<feature>/SCREEN_MIGRATION.md` — UI migration evidence if the feature also owns screens
3. Read `features/<feature>/services/**` — service layer where cross-cutting complexity usually accumulates
4. Read `features/<feature>/hooks/**` — state and data-fetch orchestration

## Repo hotspots to inspect first

- `features/<feature>/services/**` — async workflows, persistence, sync, and orchestration boundaries
- `features/<feature>/hooks/**` — stateful hooks that can hide stale closures or duplicated side effects
- `features/<feature>/stores/**` — persistent or derived state containers when present
- `features/<feature>/schemas/**` — schema and record-shape dependencies that deepen architecture risk
- `features/<feature>/screens/**` — entry surfaces that reveal cross-layer drift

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
node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature=tasks --output=.tmp/deep-audit/tasks
```

### Patch-scoped rerun

```bash
node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature=tasks --changed-files-file=.tmp/changed-files.txt --output=.tmp/deep-audit/tasks-patch
```

### Advanced or escalation path

```bash
node .agents/skills/feature-deep-audit/scripts/run_deep_scanner.js --feature-dir=features/tasks --fail-on=medium --output=.tmp/deep-audit/tasks-strict
```

## Inputs this skill expects

- one resolvable feature directory under features/<feature>
- optional changed-files list to keep the audit tied to the current patch
- feature schema, service, hook, and state-management surfaces

## Output contract

- JSON and Markdown reports with reportVersion, skillId, suiteContractVersion, featureSource, and artifactPaths metadata
- parityAudit metadata when migration or sync signals are relevant
- deterministic top-rule summaries for automation and reruns

- Primary entrypoint: `.agents/skills/feature-deep-audit/scripts/run_deep_scanner.js`

## Repo-specific triage questions

- is the feature a data-bearing surface with services, hooks, stores, or offline state?
- did readiness or triage select deep-audit as the next escalation?
- would a structural report help more than a narrow rule-based scanner for this patch?

## Manual verification after fixes

- confirm the feature still has a single clear owner for state, persistence, and side effects after the refactor
- confirm service, hook, and store layers are not duplicating transformations or network decisions
- confirm any follow-up migration or readiness recommendations reflect the actual feature boundaries

## Boundaries and false-positive guards

- do not treat thin presentational components as architectural drift unless they also own state or data writes
- use changed-files scope when a focused patch touched only part of a large feature
- escalate into security or data-layer skills when the report identifies cross-cutting issues outside the deep audit remit

## Follow-up skill chain

- `feature-security-audit`
- `feature-ship-readiness`
- `audit-triage-orchestrator`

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
