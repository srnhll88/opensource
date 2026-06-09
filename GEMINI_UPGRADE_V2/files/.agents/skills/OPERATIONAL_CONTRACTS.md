# Skills Suite Operational Contracts

This document records the suite-wide CLI, report, and documentation guarantees that automation can rely on.

## Invocation contracts

- All executable skills are intended to run from the repo root with `node .agents/skills/...` entrypoints.
- Root-aware scripts must honor `--root=<repo-root>` or `--root <repo-root>` so wrappers can launch them from outside the repo cwd.
- Changed-file-aware scripts must accept `--changed-files=<csv>` / `--changed-files <csv>` or `--changed-files-file=<path>` / `--changed-files-file <path>`.
- Custom argument parsers should accept both `--flag=value` and `--flag value` forms for string-valued flags. The validator enforces this for the most stateful flows.

## Output contracts

- Static scanners emit JSON plus Markdown, and most also emit SARIF.
- Scripts that support base-path outputs must normalize `--output=.tmp/name` into sibling `.json` and `.md` files instead of overwriting one artifact with another.
- Machine-consumed reports should expose `reportVersion`, `suiteContractVersion`, `skillId`, and `artifactPaths` when the flow emits persistent artifacts.
- Reports in the advanced v8 line should also expose `documentationPaths` and `repoSignals` when they emit persistent artifacts.
- `COMMAND_CATALOG.json` is the machine-readable source of truth for command templates and follow-up chains.
- `SKILL_CONTRACT_INDEX.json` plus each skill's `references/skill-contract.json` are the machine-readable source of repo-aware routing and hotspot guidance.

## Exit-code contracts

- `0`: completed without blocker findings.
- `1`: invocation or execution failure, or an incomplete orchestration run.
- `2`: completed successfully but surfaced merge-blocking findings.

## Feature-resolution contracts

- `audit-triage-orchestrator`, `feature-ship-readiness`, `feature-deep-audit`, and `screen-system-migrator` can infer a single feature from `--changed-files*` scope when the patch clearly maps to one feature.
- `feature-security-audit` migration/sync parity helper can infer the feature name from `--feature-dir` when `--feature` is omitted.
- Reports that rely on inference should persist the source in metadata such as `featureSelection.source`, `meta.featureSource`, or `featureSource`.

## Manifest and catalog contract

- `.agents/skills/SUITE_MANIFEST.json` is the machine-readable index of this suite.
- `.agents/skills/COMMAND_CATALOG.json` is the machine-readable index of command templates and workflow chains.
- `.agents/skills/SKILL_CONTRACT_INDEX.json` is the machine-readable index of per-skill contracts and operating playbooks.
- The validator checks that every executable skill directory has a manifest entry, `README.md`, `SKILL.md`, `agents/openai.yaml`, and a matching command-catalog entry.
- `SKILL.md` frontmatter `name` must remain identical to the directory name.

## Documentation truthfulness contract

- `README.md` and `SKILL.md` for each skill must mention the real executable entrypoint(s), outputs, and the scope flags the skill actually supports.
- Skills with changed-file support must mention `--changed-files` or `--changed-files-file` in both docs.
- Every skill must ship `references/skill-contract.json` and `references/operating-playbook.md`, and both docs must point to them.
- Reference-only skills must say clearly that they do not emit executable scanner artifacts.
- Run `node .agents/skills/tests/run_doc_contracts.js --root <repo-root>` and `node .agents/skills/tests/validate_skill_contracts.js --root <repo-root>` to validate these guarantees.

## Validator contract

Run from the repo root:

```bash
node .agents/skills/tests/validate_skill_suite.js --root <repo-root>
```

The validator must prove:

- smoke execution for the full suite on a real repo snapshot
- root-override behavior from outside the repo cwd
- changed-file metadata persistence where patch scoping matters
- base-path output normalization for scripts that support it
- space-form CLI parsing for the stateful feature-level flows
- feature inference from changed-files or `--feature-dir` where documented
- manifest coverage and frontmatter drift detection
- rule-catalog sync and fixture contracts
- doc-contract and command-catalog coverage

## Truthful rule-catalog contract

- Rule-bearing audits must keep `references/rule-catalog.json` in sync with the executable rule implementation.
- Generated markdown references such as `references/rules.md`, `references/rules-matrix.md`, and `references/checklist.md` are derived artifacts and should not advertise rule IDs that the scripts do not emit.
- Run `node .agents/skills/tests/sync_rule_catalogs.js --root <repo-root> --write` after rule edits, and `--check` in CI.

## Governed suppression contract

- Static scanners that document suppression support must accept `--suppressions`, `--strict-suppressions`, and `--suppression-ledger-out`.
- Valid suppression entries require owner, reason, expiry, and scope/file metadata.
- When `--strict-suppressions=true`, governance problems become `exit=2` even if the underlying audit findings would otherwise be non-blocking.
- Reports persist `suppressedFindings` and `suppressionSummary`, and optional ledgers persist the matched entries plus governance failures.

## Fix-plan contract

- Rule-bearing scanners may emit `--emit-fix-plan` artifacts when a finding exposes fix metadata.
- Fix plans are advisory only; the audits do not mutate source files themselves.
- If multiple rules propose conflicting safe replacements for the same file/search target, the report must keep one preferred fix and persist the conflict resolution metadata instead of emitting contradictory edits.

## Fixture-regression contract

- `.agents/skills/tests/run_fixture_contracts.js --root <repo-root>` must pass on the bundled mini fixture repo.
- The fixture suite proves exact rule IDs, suppression governance, and fix-plan behavior for the most failure-prone scanners.
