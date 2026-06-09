# Report Consumption Guide

This suite now aims to keep machine-consumed report metadata consistent.

## Common machine fields

- `reportVersion`: `2.5.0` for the newest explicit machine contracts in this bundle.
- `suiteContractVersion`: `2026-04-v8` to tie reports back to the bundle contract line.
- `skillId`: stable identifier matching the skill directory name.
- `artifactPaths`: root-relative paths to the emitted JSON/Markdown/SARIF artifacts when the skill is executable.
- `documentationPaths`: repo-relative pointers to `README.md`, `SKILL.md`, `skill-contract.json`, `operating-playbook.md`, and the suite catalogs when the flow emits persistent artifacts.
- `repoSignals`: small repo-profile hints such as DSv2, templates, PowerSync, and feature-count availability when the flow emits persistent artifacts.

## Exit codes

- `0`: the skill ran successfully without blocker findings.
- `1`: invocation or execution failure, or an incomplete orchestration result.
- `2`: the skill ran successfully and surfaced blockers.

## Patch-scoped execution

- Prefer `--changed-files=<csv>` or `--changed-files-file=<path>` for repeatable patch reviews.
- Keep the same changed-files scope across readiness, specialized audits, and triage when comparing reruns.

## Catalog-driven execution

- `COMMAND_CATALOG.json` is the machine-readable source of command templates and workflow chains.
- `SKILL_SELECTION_MATRIX.md` is the fastest human lookup table for choosing the right skill.


## Contract-driven routing

- `SKILL_CONTRACT_INDEX.json` maps each skill to its per-skill contract and operating playbook.
- The per-skill `skill-contract.json` files carry repo hotspots, manual verification checks, and false-positive guards that are safe for wrappers to inspect.
