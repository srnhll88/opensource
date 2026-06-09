# Privacy RLS Storage Audit Operating Playbook

## Repo hotspots to inspect first

- `supabase/migrations/**`
- `supabase/functions/**`
- `database/**`
- `auth/**`
- `features/tasks/**`
- `shared/**`

## Run order

1. Read `references/skill-contract.json`.
2. Identify the patch scope from `git diff --name-only` or the user's named files.
3. Run the scanner with `--changed-files-file` when possible.
4. Fix findings in the source of truth, not generated mirrors, unless the finding is specifically about generated output drift.
5. Regenerate derived artifacts if the fix changes skill/rule/instruction generation.

## Manual verification after fixes

- review Supabase dashboard policies manually for production project
- run existing security and migration audits
- verify public buckets are intentionally documented

## False positive guards

- Confirm the finding is grounded in a real path in this repository.
- Confirm the file is not a vendored, generated, build, dist, or temporary artifact unless this skill explicitly audits generated outputs.
- Confirm patch-scoped runs do not hide related root-level instruction or governance files.

## Exit code interpretation

- `0`: clean
- `1`: invocation/runtime failure
- `2`: completed with blocking findings

Use `skill-contract.json` for machine-readable routing and command metadata.
