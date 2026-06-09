---
name: privacy-rls-storage-audit
description: Audit Supabase row-level-security, storage bucket privacy, service-role exposure, and PII logging risks. Use when touching AI instructions, governance, docs, security policy, release infrastructure, or before a major merge depending on this skill's scope.
---

# Privacy RLS Storage Audit

## Mission

Audit Supabase row-level-security, storage bucket privacy, service-role exposure, and PII logging risks.

## Use this skill when

- a patch changes the related repo surface
- before release or PR merge when this domain is in scope
- when another scanner points to this skill as a follow-up

## Read first in this repo

1. `AGENTS.md` — cross-agent operating contract
2. `CLAUDE.md` — actionable AI coding rules
3. `.agents/skills/AGENTS.md` — suite contract
4. `references/skill-contract.json` — machine-readable metadata
5. `references/operating-playbook.md` — human operating checklist

## Repo hotspots to inspect first

- `supabase/migrations/**`
- `supabase/functions/**`
- `database/**`
- `auth/**`
- `features/tasks/**`
- `shared/**`

## Standard command paths

```bash
node .agents/skills/privacy-rls-storage-audit/scripts/run_privacy_rls_storage_audit.js --root . --output=.tmp/privacy-rls-storage-audit.json
node .agents/skills/privacy-rls-storage-audit/scripts/run_privacy_rls_storage_audit.js --root . --changed-files-file=.tmp/changed-files.txt --output=.tmp/privacy-rls-storage-audit-patch.json
```

## Inputs this skill expects

- real repository files under the hotspots above
- optional changed-files scope
- optional governed suppression ledger

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- Primary entrypoint: `.agents/skills/privacy-rls-storage-audit/scripts/run_privacy_rls_storage_audit.js`

## Manual verification after fixes

- review Supabase dashboard policies manually for production project
- run existing security and migration audits
- verify public buckets are intentionally documented

## Boundaries and false-positive guards

- Do not flag generated outputs when the canonical generator is correct and the generated mirror has been regenerated.
- Do not treat an accepted, documented exception as clean unless it has an owner, reason, and expiry in a governed suppression ledger.
- Prefer repo-grounded evidence over generic best-practice claims.

## Follow-up skill chain

- `feature-security-audit`
- `secrets-and-env-audit`
- `migration-safety-audit`

## CLI options and suppressions

- `--root`: Specify the root folder of the project to audit.
- `--changed-files`: CSV list of changed files for patch-scoped audits.
- `--changed-files-file`: Path to a file containing changed files.
- `--suppressions`: Path to a JSON governed suppressions ledger.
- `--strict-suppressions`: Set to true to enforce strict suppressions matching.

## References

- `references/checklist.md`
- `references/rules.md`
- `references/rule-catalog.json`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
