# Supabase PowerSync Data Layer Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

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

## Triage questions

- does the feature need local-first reads, offline mutation durability, or direct remote writes?
- is the patch moving code between repositories, hooks, and services in a way that changes ownership?
- are audit findings pointing at architecture drift rather than a narrow bug fix?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm the chosen ownership model explains offline behavior, retries, and read/write latency for the feature
- confirm responsibilities are clearly split across repositories, hooks, services, schema, and sync rules
- confirm readiness, security, and offline-sync follow-up runs are scheduled before merge when architecture changed

## Boundaries and false-positive guards

- do not force PowerSync onto purely remote or admin-only flows that do not benefit from local-first behavior
- do not assume a one-line code smell should be solved with an architecture rewrite when the ownership model is already correct
- use this skill for design decisions and refactors; it does not replace the executable audits for merge gating

## Canonical command templates

### Feature-scoped

Read the referenced documents and capture a short decision record before changing code.

### Patch-scoped rerun

Read references/patterns.md against the changed services, hooks, schema, migrations, and sync rules to confirm the architecture still matches repo conventions.

### Advanced or escalation

After deciding the target architecture, run feature-ship-readiness and feature-security-audit/feature-migration-sync-audit on the affected feature before merge.

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/supabase-powersync-data-layer/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#supabase-powersync-data-layer`
