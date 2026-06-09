# Skill Selection Matrix

Use this matrix to decide which skill should run first for a given patch or feature review.

| Situation | First skill | Supporting skills | Why |
| --- | --- | --- | --- |
| New feature or broad merge review | `feature-ship-readiness` | `audit-triage-orchestrator`, `feature-security-audit`, `testing-quality-audit` | Start by selecting the minimum required audits instead of guessing. |
| Screen migration or DSv2 refactor | `screen-system-migrator` | `design-system-compat-auditor`, `accessibility-audit`, `performance-audit` | Reconcile docs with real screens before enforcing UI policy. |
| Data-layer refactor or new local-first flow | `supabase-powersync-data-layer` | `feature-ship-readiness`, `feature-security-audit`, `offline-sync-audit`, `data-integrity-audit` | Decide the architecture before arguing about individual code smells. |
| Privileged writes, auth, routes, or storage changes | `feature-security-audit` | `feature-migration-sync-audit`, `audit-triage-orchestrator` | Security and parity need a feature-scoped review immediately. |
| Patch-only rerun for touched files | `feature-ship-readiness` | any patch-scoped audit plus `audit-triage-orchestrator` | Preserve changed-files scope and avoid a full-repo pass. |
| Translation or locale regressions | `i18n-audit` | `accessibility-audit`, `feature-ship-readiness` | Catch hardcoded copy, missing keys, and date/time drift. |
| Offline queue, retry, or replay issues | `offline-sync-audit` | `supabase-powersync-data-layer`, `feature-security-audit` | These defects often combine architecture and state-flow risks. |
| Weak tests or low confidence around changed services/hooks | `testing-quality-audit` | `feature-ship-readiness`, `feature-deep-audit` | Confirm real executable coverage and async hygiene before merge. |

For machine-readable command templates and follow-up chains, read `COMMAND_CATALOG.json`.


Use `SKILL_CONTRACT_INDEX.json` when you need a machine-readable route into the correct per-skill `skill-contract.json` and `operating-playbook.md`.
