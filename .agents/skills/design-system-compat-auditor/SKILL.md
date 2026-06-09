---
name: design-system-compat-auditor
description: audit ui scopes for design-system-v2 alignment, canonical screen shell usage, token discipline, and baseline regression. use when refactoring screens, shared ui, template adoption, or any patch that might drift from the repo ui contract.
---

# Design System Compatibility Auditor

## Mission

DSv2 compatibility and regression scanner for screen shells, imports, tokens, and baseline drift.

## Use this skill when

- a screen or component is migrating into design-system-v2 or shared templates
- a patch touches design-system imports, theme tokens, or canonical screen usage
- you need a gate or baseline comparison before a UI-heavy merge

## Read first in this repo

1. Read `.ui-audit-config.json` — repo policy for UI audit ownership, allowlists, and compatibility rules
2. Read `.ui-baseline.json` — existing baseline contract for gate-mode comparisons
3. Read `docs/DESIGN_SYSTEM.md` — the canonical UI guide the repo README points to
4. Read `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md` — source of truth for DSv2 ownership and canonical imports
5. Read `design-system-v2/components/screen/index.ts` — the exported shared screen templates the repo wants to preserve

## Repo hotspots to inspect first

- `features/<feature>/screens/**` — screen shells and layout surfaces that most often drift from DSv2 policy
- `features/<feature>/components/**` — feature-local components likely to bypass shared primitives
- `design-system-v2/components/**` — canonical DSv2 imports and wrappers
- `design-system-v2/components/screen/**` — template shells that should replace ad-hoc screen scaffolding
- `features/<feature>/SCREEN_MIGRATION.md` — feature-local migration baseline when it exists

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
node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js --mode=report --dirs=features/tasks --output=.tmp/design-system/tasks.json
```

### Patch-scoped rerun

```bash
node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js --mode=gate --dirs=features/tasks,shared --changed-files-file=.tmp/changed-files.txt --baseline=.ui-baseline.json --output=.tmp/design-system/tasks-patch.json --emit-fix-plan
```

### Advanced or escalation path

```bash
node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js --mode=gate --dirs=features/tasks --suppressions=.audit-suppressions.json --strict-suppressions=true --suppression-ledger-out=.tmp/design-system/tasks-suppressions.json --output=.tmp/design-system/tasks-governed.json --emit-fix-plan
```

## Inputs this skill expects

- screen and component files under the target dirs
- .ui-audit-config.json and optional .ui-baseline.json at repo root
- design-system-v2 ownership map and shared template exports

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- optional fix-plan JSON for safe import normalization
- optional suppression ledger JSON when using governed suppressions

- Primary entrypoint: `.agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js`

## Repo-specific triage questions

- is the patch changing shell components, template adoption, DSv2 imports, or theme tokens?
- does the feature already have SCREEN_MIGRATION.md or a UI guide section that should override generic advice?
- should the compatibility report immediately chain into accessibility or performance work?

## Manual verification after fixes

- confirm the patch uses the canonical screen shell or template instead of a near-duplicate wrapper
- confirm theme tokens, spacing, typography, and import paths match the ownership map after fixes
- confirm any safe fix-plan edits do not conflict with an in-progress screen migration plan

## Boundaries and false-positive guards

- do not migrate a screen away from canonical Screen when the migration doc explicitly says it should stay on Screen
- respect governed suppressions only when they include owner, reason, expiry, and scope
- rerun against changed files and the same baseline so gate-mode comparisons stay deterministic

## Follow-up skill chain

- `screen-system-migrator`
- `accessibility-audit`
- `audit-triage-orchestrator`

Use `references/skill-contract.json` when Codex or wrappers need machine-readable metadata. Use `references/operating-playbook.md` when a human or agent needs the repo-aware read order and manual verification checklist.

## References

- `references/checklist.md`
- `references/rules-matrix.md`
- `references/rule-catalog.json`
- `references/ui-audit-config.example.json`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
