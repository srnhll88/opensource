# Feature Security Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `auth/` — auth gates, session handling, and privilege boundaries
2. Read `database/schema.ts` — canonical schema and table registration for feature data
3. Read `database/sync-rules/sync-rules.yaml` — replication scope and sync exposure of tables
4. Read `supabase/functions/` — server or edge logic that may enforce policy outside the client

## Repo hotspots to inspect first

- `features/<feature>/services/**` — write paths, queries, deep links, and sensitive orchestration
- `features/<feature>/screens/**` — privileged routes and user-triggered mutations
- `supabase/**` — database, SQL, and policy-related assets
- `supabase/functions/**` — backend surfaces that can mitigate or create security risk
- `.security/reports/**` — historic deep/security artifacts already committed in the snapshot

## Triage questions

- does the patch touch auth, storage, privileged routes, direct writes, or user-scoped data?
- does the feature also need migration/sync parity review because schema or sync-rules changed?
- should the security report feed triage immediately because the patch spans UI, data, and server surfaces?

## Recommended execution rhythm

1. Resolve the narrowest feature or directory scope that still represents the changed behavior.
2. Read the repo artifacts listed above before trusting the scanner output.
3. Run the feature-scoped or patch-scoped command, fix blocker-level issues, then rerun on the same scope.
4. Hand the result to the listed follow-up skills when the root cause is in another domain.

## Manual verification after fixes

- confirm every privileged read or write path is scoped to the current user, record, or tenant as intended
- confirm deep links, route params, and storage usage cannot bypass auth or privilege checks
- confirm security findings that really stem from migration or sync parity are handed off to the parity helper or data-layer skill

## Boundaries and false-positive guards

- do not flag parameterized or allowlisted query builders as injection risks just because they compose SQL strings
- do not assume a client-only concern is safe if the same patch added a new server or policy surface
- treat migration/sync parity as a first-class companion check whenever tables, schema, or sync rules changed

## Canonical command templates

### Feature-scoped

node .agents/skills/feature-security-audit/scripts/run_feature_security_audit.js --feature=tasks --report-dir=.tmp/security/tasks

### Patch-scoped rerun

node .agents/skills/feature-security-audit/scripts/run_feature_security_audit.js --feature=tasks --changed-files-file=.tmp/changed-files.txt --report-dir=.tmp/security/tasks-patch

### Advanced or escalation

node .agents/skills/feature-security-audit/scripts/run_feature_migration_sync_audit.js --feature=tasks --feature-dir=features/tasks --output=.tmp/security/tasks-sync-parity

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/feature-security-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#feature-security-audit`
