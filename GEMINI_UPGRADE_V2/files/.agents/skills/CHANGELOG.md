# Skills Suite Changelog


## Seventh-pass finalization

- added `COMMAND_CATALOG.json` as the machine-readable command and workflow index for Codex CLI
- added `SKILL_SELECTION_MATRIX.md`, `END_TO_END_WORKFLOWS.md`, and `REPORT_CONSUMPTION_GUIDE.md` as operator playbooks
- rewrote every skill `SKILL.md` and `README.md` around repo-aware investigation order, feature and patch commands, artifact contracts, and follow-up chains
- upgraded `SUITE_MANIFEST.json` with command-catalog pointers, report-contract metadata, follow-up skills, and validation-contract declarations
- added `.agents/skills/tests/run_doc_contracts.js` and `.agents/skills/tests/validate_command_catalog.js` and folded both into the suite validator
- standardized explicit report metadata for feature-deep-audit, feature-ship-readiness, feature-security-audit, feature-migration-sync-audit, and screen-system-migrator so wrappers can rely on `reportVersion`, `suiteContractVersion`, `skillId`, and `artifactPaths`

## Sixth-pass handoff accuracy

- clarified that this replacement bundle only targets `.agents/skills/` and must not overwrite `.agents/skills/` or `.agents/skills/`
- corrected repo-profile wording so the snapshot description now reflects `features/`, `games/`, and `gamesnew/` more precisely

## Major upgrades

- Added `.agents/skills/_shared/repo_context.js` for repo-aware discovery of design-system-v2 ownership, shared templates, feature migration docs, schema metadata, UI config, and baseline files.
- Reworked `.agents/skills/_shared/audit_toolkit.js` to support changed-files filters, owner inference, repo summaries, and consistent report contracts.
- Rebuilt `design-system-compat-auditor` around the real `design-system-v2` package, `.ui-audit-config.json`, `.ui-baseline.json`, and `design-system-v2/components/screen/index.ts`.
- Rebuilt `screen-system-migrator` so it uses `features/*/SCREEN_MIGRATION.md` plus live scanning instead of stale `docs/screen-system/*` dependencies.
- Rebuilt feature migration and sync parity checks so they parse real schema tables instead of misreading column names as tables.
- Extended `feature-deep-audit` with sync/schema parity signals so it now surfaces real repo drift instead of silent zero-finding runs.
- Reworked `audit-triage-orchestrator` to normalize outputs, keep owner routing consistent, preserve changed-files scope, and colocate child artifacts in a caller-controlled work dir.
- Reworked `tests/validate_skill_suite.js` so it validates against a real repo root and checks key CLI/report contracts instead of only smoke-running scripts.

## Second-pass hardening

- `audit-triage-orchestrator`
  - now records `runFailures` when a child audit crashes or exits unexpectedly
  - now exits `1` for incomplete triage runs instead of silently returning success when no queue items were produced
  - now keeps unknown and feature owners from sorting ahead of explicit platform owners
- `feature-ship-readiness`
  - now treats nested audit blocker exits as readiness failures instead of warnings
  - now preserves `--work-dir` in direct triage follow-up commands
  - now recommends a direct sync-parity helper command instead of only rerunning readiness itself
- `screen-system-migrator`
  - now supports `--root` in the executable path, not only in shared arg parsing
  - is now import-safe for validator contracts and other in-process tooling
  - now normalizes base-path outputs into sibling `.json` and `.md` files
- `feature-security-audit` parity helper
  - now normalizes base-path outputs into sibling `.json` and `.md` files
  - now logs both JSON and Markdown artifact paths explicitly
- `validate_skill_suite.js`
  - now has inline contracts for triage child-run failure propagation
  - now has inline contracts for readiness blocker propagation
  - now has inline contracts for extensionless/base-path output handling in sync-parity and screen-system summaries

## Third-pass hardening

- `.agents/skills/_shared/audit_toolkit.js`
  - added `parseCommonArgsWithRoot()` so feature resolution and output normalization can safely honor `--root`
  - added `buildSidecarPaths()` so JSON and Markdown sidecars are normalized consistently across scripts
- root-aware static audits
  - `accessibility-audit`, `data-integrity-audit`, `i18n-audit`, `offline-sync-audit`, `performance-audit`, `testing-quality-audit`, and `design-system-compat-auditor` now resolve feature paths, relative outputs, and owner metadata against the provided repo root even when launched from outside the repo cwd
- `feature-deep-audit`
  - no longer exits the parent process at import time when `typescript` is missing
  - now returns an actionable `exit=1` error so orchestrators can report the failure cleanly
  - now normalizes base-path output requests into sibling `.json/.md` artifacts through the shared helper
- `feature-security-audit` parity helper
  - now uses the shared sidecar-path helper for output normalization instead of a one-off implementation
- `feature-ship-readiness`
  - now adds a `screenMigrationDoc` check for UI features so missing `features/<feature>/SCREEN_MIGRATION.md` evidence is visible before merge
  - now auto-selects `feature-deep-audit` when data-bearing services, hooks, direct Supabase calls, or PowerSync paths are present
  - now recommends direct deep-audit and screen migration summary commands when those flows are relevant
  - now records `meta.screenMigrationDoc` in the JSON report for automation consumers
- `audit-triage-orchestrator`
  - now documents and supports `deep-audit` as a first-class child audit in feature-like scopes
- `validate_skill_suite.js`
  - now has root-override contracts for the main static scanners and design-system report mode, executed from outside the repo cwd
  - now has a deep-audit import-safety contract
  - now has a deep-audit base-path output contract
  - now has a readiness-selection contract that checks deep-audit requirement logic, screen migration doc checks, and recommended follow-up commands


## Fourth-pass hardening

- `.agents/skills/_shared/audit_toolkit.js`
  - unknown extra flags supplied as `--flag value` now populate `args.extras` consistently instead of degrading to bare booleans
  - added `inferSingleFeatureFromPaths()` so changed-file-scoped flows can infer the target feature when patch scope is unambiguous
- `audit-triage-orchestrator`
  - now records `featureSelection.source` and can infer feature-scoped child audits directly from `--changed-files*`
  - now supports space-form `--work-dir <path>` and other extra flags through the shared parser contract
- `feature-ship-readiness`
  - now accepts both equals-form and space-form values for all string flags
  - now resolves the feature from `--changed-files*` when the patch maps to a single feature
  - now emits `reportVersion` and `meta.featureSource` for automation consumers
- `feature-deep-audit`
  - now accepts `--feature-dir` as an explicit alias in addition to `--feature`
  - now accepts space-form values for report-dir, output, fail-on, root, and changed-files
  - now emits `reportVersion` and `featureSource`
- `feature-security-audit` parity helper
  - now infers the feature from `--feature-dir` when `--feature` is omitted
  - now emits `reportVersion` and structured summary counts for automation consumers
  - now treats all blocking severities uniformly when computing exit `2`
- `screen-system-migrator`
  - now infers the feature from changed-files scope when the patch clearly maps to one feature
  - now emits `reportVersion` and `featureSource`
- suite metadata
  - added `SUITE_MANIFEST.json` as a machine-readable inventory of all skill directories and script contracts
  - added `OPERATIONAL_CONTRACTS.md` as the shared CLI/output/exit-code reference
- `validate_skill_suite.js`
  - now validates manifest coverage, README/SKILL/agent file presence, and frontmatter name drift
  - now proves space-form parsing for triage, readiness, deep-audit, sync-parity, and screen-system flows
  - now proves feature inference from changed-files and `--feature-dir` where the suite documents those behaviors

## Practical fixes by skill

- `design-system-compat-auditor`
  - added ownership-map parsing
  - added template-export parsing
  - aligned policy and baseline parsing to the real repo files
  - reduced DS-internal noise by default
  - added safe import autofixes for barrel normalization
- `screen-system-migrator`
  - removed hard dependency on missing inventory docs
  - added feature-doc parsing and shell classification
  - added realistic template recommendations
  - now records changed-file focus metadata in its report payload
- `feature-security-audit`
  - replaced weak schema/sync parity extraction with real schema parsing
  - now honors changed-files filtering in the main feature audit and persists that filter in the JSON report
- `feature-deep-audit`
  - now consumes migration/sync parity signals
  - now honors changed-files filtering for feature code scans and persists the filter in report options
- `audit-triage-orchestrator`
  - now passes changed-files scope to child audits
  - now supports `--work-dir` so child artifacts stay beside the summary
  - now records child artifact paths plus work-dir metadata in its reports
- `feature-ship-readiness`
  - now recommends direct `node .agents/skills/...` commands instead of unreliable wrapper scripts
  - now preserves changed-file scope and optional audit work-dir in follow-up commands
- `accessibility`, `data-integrity`, `i18n`, `offline-sync`, `performance`, `testing-quality`
  - now expose changed-files support in their CLI help text so patch-scoped usage is discoverable
  - now support root-safe execution from outside the repo cwd

## Documentation cleanup

- Replaced stale wrapper-script guidance with direct `node .agents/skills/...` commands.
- Replaced generic examples with repo-real paths and DSv2/shared-template references.
- Rewrote each skill `SKILL.md` and `README.md` so supported arguments, outputs, and mode semantics now match the real scripts.
- Added `REPO_CONTEXT.md` and `REPLACEMENT_GUIDE.md` to make the suite easier to adopt and maintain.

## Fifth-pass hardening

- `.agents/skills/_shared/suppressions.js`
  - added suite-wide governed suppression parsing and validation
  - enforces owner, reason, expiry, and scope/file metadata before a suppression can be trusted
  - can emit suppression ledgers for automation and audit trails
- `.agents/skills/_shared/audit_toolkit.js`
  - now applies governed suppressions before summary aggregation
  - now emits `suppressedFindings`, `suppressionSummary`, optional suppression ledgers, and optional fix plans
  - now resolves conflicting safe replacement fixes by keeping the higher-priority fix and persisting explicit conflict metadata
- `.agents/skills/_shared/rule_catalog.js`
  - added implementation-driven rule extraction from executable scripts
  - now generates deterministic `references/rule-catalog.json` plus truthful markdown rule catalogs/checklists
- rule-bearing scanner docs
  - `accessibility-audit`, `data-integrity-audit`, `design-system-compat-auditor`, `i18n-audit`, `offline-sync-audit`, `performance-audit`, and `testing-quality-audit` now document governed suppression flags, fix-plan emission, and generated rule catalogs in both `README.md` and `SKILL.md`
- fixture validation
  - added `.agents/skills/tests/fixtures/mini-repo` as a deterministic regression harness
  - added `.agents/skills/tests/run_fixture_contracts.js`
  - validator now requires both `rule-catalog-sync` and `fixture-contracts` to pass
- suite metadata
  - `SUITE_MANIFEST.json` now records v5 contract metadata, generated rule-catalog paths, suppression/fix-plan support, and validation contract coverage
