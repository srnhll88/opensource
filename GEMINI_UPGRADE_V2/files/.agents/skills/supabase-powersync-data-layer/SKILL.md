---
name: supabase-powersync-data-layer
description: guide local-first data-layer decisions, service boundaries, schema and sync parity, and the readiness or audit workflow around powersync plus supabase. use when designing or refactoring repository, sync, and offline-first data flows.
---

# Supabase PowerSync Data Layer

## Mission

Reference skill for choosing PowerSync, direct Supabase, or a hybrid design in this repo.

## Use this skill when

- a new feature needs a local-first versus direct-write decision
- a refactor is moving code between repositories, hooks, and services
- audit or readiness findings point to a data-layer architecture problem rather than a one-line bug

## Read first in this repo

1. Read `database/schema.ts` — canonical schema registration for local-first tables
2. Read `database/powersync.ts` — PowerSync integration and local-first behavior
3. Read `database/PowerSyncProvider.tsx` — provider wiring and hydration behavior
4. Read `database/sync-rules/sync-rules.yaml` — sync exposure rules that influence architecture choice
5. Read `supabase/functions/` — server-side surfaces that may own policy or direct Supabase behavior

## Repo hotspots to inspect first

- `features/<feature>/services/**` — service ownership and write-path responsibilities
- `features/<feature>/hooks/**` — data-fetch and cache ownership at the feature layer
- `database/**` — shared schema, sync, and repository infrastructure
- `supabase/**` — remote schema, SQL, and policy surfaces
- `supabase/functions/**` — backend or edge code that may justify direct-write designs

## Investigation flow

1. Resolve the smallest feature, directory, or changed-files scope that still represents the current patch.
2. Read the repo artifacts listed above before trusting the skill output.
3. Run the feature-scoped command for discovery, then rerun the patch-scoped command once the fix surface is smaller.
4. Preserve `--root`, `--changed-files`, and `--changed-files-file` on reruns whenever the skill supports them so outputs stay comparable.
5. Chain into the listed follow-up skills when the report shows the root cause is in another domain.

## Standard command paths

All executable commands can also be launched from outside the repo cwd with `--root=/path/to/repo` or `--root /path/to/repo`.

### Feature-scoped run

```text
Read references/decision-matrix.md, then map the feature to PowerSync, direct Supabase, or hybrid ownership before writing code.
```

### Patch-scoped rerun

```text
Read references/patterns.md against the changed services, hooks, schema, migrations, and sync rules to confirm the architecture still matches repo conventions.
```

### Advanced or escalation path

```text
After deciding the target architecture, run feature-ship-readiness and feature-security-audit/feature-migration-sync-audit on the affected feature before merge.
```

## Inputs this skill expects

- planned or changed service, hook, schema, migration, and sync-rule surfaces
- database/schema.ts, database/powersync.ts, database/PowerSyncProvider.tsx, and database/sync-rules/sync-rules.yaml
- the feature’s expected read/write, offline, and retry behavior

## Output contract

- guidance only; no executable scanner artifacts are produced
- a concrete decision record for PowerSync versus Supabase ownership
- a follow-up checklist of schema, service, audit, and readiness steps

- This is a guidance-only skill. It does not emit scanner artifacts and should be used to choose architecture, boundaries, and follow-up audits.

## Repo-specific triage questions

- does the feature need local-first reads, offline mutation durability, or direct remote writes?
- is the patch moving code between repositories, hooks, and services in a way that changes ownership?
- are audit findings pointing at architecture drift rather than a narrow bug fix?

## Manual verification after fixes

- confirm the chosen ownership model explains offline behavior, retries, and read/write latency for the feature
- confirm responsibilities are clearly split across repositories, hooks, services, schema, and sync rules
- confirm readiness, security, and offline-sync follow-up runs are scheduled before merge when architecture changed

## Boundaries and false-positive guards

- do not force PowerSync onto purely remote or admin-only flows that do not benefit from local-first behavior
- do not assume a one-line code smell should be solved with an architecture rewrite when the ownership model is already correct
- use this skill for design decisions and refactors; it does not replace the executable audits for merge gating

## Follow-up skill chain

- `feature-ship-readiness`
- `feature-security-audit`
- `offline-sync-audit`

Use `references/skill-contract.json` when Codex or wrappers need machine-readable metadata. Use `references/operating-playbook.md` when a human or agent needs the repo-aware read order and manual verification checklist.

## References

- `references/decision-matrix.md`
- `references/patterns.md`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
