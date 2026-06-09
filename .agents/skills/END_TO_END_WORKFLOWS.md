# End-to-End Workflows

These workflows are the human-readable companion to `COMMAND_CATALOG.json`.

## 1) Default feature review

1. Run `feature-ship-readiness` first.
2. If multiple audits are required, run `audit-triage-orchestrator` with an explicit `--work-dir`.
3. Run the specialized audits selected by readiness or triage.
4. Fix blocker findings, then rerun the smallest possible patch-scoped commands.
5. Re-run readiness at the end so the final report reflects the post-fix state.

## 2) UI migration workflow

1. Run `screen-system-migrator` to reconcile `SCREEN_MIGRATION.md` with the current feature state.
2. Run `design-system-compat-auditor` in report or gate mode.
3. Run `accessibility-audit` for static blockers, then confirm TalkBack/VoiceOver manually.
4. Run `performance-audit` if the migration touched heavy screens or long lists.

## 3) Data-layer workflow

1. Use `supabase-powersync-data-layer` to choose PowerSync, direct Supabase, or hybrid ownership.
2. Run `feature-ship-readiness` to validate registry, schema, sync, and test evidence.
3. Run `feature-security-audit` plus the migration/sync parity helper.
4. Run `offline-sync-audit` and `data-integrity-audit` if writes, retries, or schema-shaping logic changed.

## 4) Patch-scoped rerun workflow

1. Save the changed file list to a stable text file.
2. Prefer the `patchCommand` recipe from `COMMAND_CATALOG.json` for the selected skill.
3. Preserve the same changed-files list across readiness, specialized audits, and triage so reports stay comparable.
4. Use triage only after the patch-scoped child reports exist.


For every workflow above, read the selected skill's `references/skill-contract.json` and `references/operating-playbook.md` before making code changes so the rerun scope and manual verification remain grounded in the actual memo snapshot.
