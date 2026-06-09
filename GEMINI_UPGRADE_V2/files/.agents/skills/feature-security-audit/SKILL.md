---
name: feature-security-audit
description: audit one feature for authz, injection, storage, route, edge-function, and sync-adjacent security issues, plus schema and sync parity signals. use for data-bearing features, deep-linkable routes, or any risky merge touching privileged flows.
---

# Feature Security Audit

## Mission

Feature-level security scanner plus migration/sync parity helper for privileged or data-bearing flows.

## Use this skill when

- a feature touches privileged routes, user-scoped data, storage, edge functions, or direct Supabase access
- readiness marks feature-migration-sync-audit or security as required
- a patch changes auth, deep links, query construction, or data writes and needs a merge gate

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
node .agents/skills/feature-security-audit/scripts/run_feature_security_audit.js --feature=tasks --report-dir=.tmp/security/tasks
```

### Patch-scoped rerun

```bash
node .agents/skills/feature-security-audit/scripts/run_feature_security_audit.js --feature=tasks --changed-files-file=.tmp/changed-files.txt --report-dir=.tmp/security/tasks-patch
```

### Advanced or escalation path

```bash
node .agents/skills/feature-security-audit/scripts/run_feature_migration_sync_audit.js --feature=tasks --feature-dir=features/tasks --output=.tmp/security/tasks-sync-parity
```

## Inputs this skill expects

- feature service, route, storage, auth, and write-path files
- database/schema.ts, migrations, and database/sync-rules/sync-rules.yaml for parity analysis
- optional feature-dir override when inferring the feature from path context

## Output contract

- main audit Markdown, JSON, and SARIF with reportVersion, skillId, suiteContractVersion, changedFiles, and artifactPaths metadata
- migration/sync parity helper JSON and Markdown with reportVersion, skillId, suiteContractVersion, featureSource, and summary metadata
- ranked findings by severity and structured category summaries

- Primary entrypoint: `.agents/skills/feature-security-audit/scripts/run_feature_security_audit.js`
- Secondary entrypoint: `.agents/skills/feature-security-audit/scripts/run_feature_migration_sync_audit.js`

## Repo-specific triage questions

- does the patch touch auth, storage, privileged routes, direct writes, or user-scoped data?
- does the feature also need migration/sync parity review because schema or sync-rules changed?
- should the security report feed triage immediately because the patch spans UI, data, and server surfaces?

## Manual verification after fixes

- confirm every privileged read or write path is scoped to the current user, record, or tenant as intended
- confirm deep links, route params, and storage usage cannot bypass auth or privilege checks
- confirm security findings that really stem from migration or sync parity are handed off to the parity helper or data-layer skill

## Boundaries and false-positive guards

- do not flag parameterized or allowlisted query builders as injection risks just because they compose SQL strings
- do not assume a client-only concern is safe if the same patch added a new server or policy surface
- treat migration/sync parity as a first-class companion check whenever tables, schema, or sync rules changed

## Follow-up skill chain

- `audit-triage-orchestrator`
- `supabase-powersync-data-layer`
- `feature-ship-readiness`

Use `references/skill-contract.json` when Codex or wrappers need machine-readable metadata. Use `references/operating-playbook.md` when a human or agent needs the repo-aware read order and manual verification checklist.

## References

- `references/checklist.md`
- `references/severity-model.md`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
