---
name: bundle-and-asset-audit
description: audit bundles, assets configuration, image sizes, and asset imports for optimization targets, expo-image usage, and size limits. Use when adding assets, changing metro configurations, or verifying performance.
---

# Bundle & Asset Audit

## Mission

Static assets and bundle size budget analyzer to keep application bundle lightweight and load-time fast.

## Use this skill when

- a patch introduces new image, video, or font assets under `assets/`
- bundle size configurations in `metro.config.js` are altered
- checking application performance or budget limits in `perf-budgets.json`

## Read first in this repo

1. Read `metro.config.js` — bundler extension and transformer config
2. Read `perf-budgets.json` — threshold targets for size limits

## Repo hotspots to inspect first

- `assets/` — directory containing static media/fonts
- `metro.config.js` — configures asset and transformer extension pipelines
- `perf-budgets.json` — contains size budgets

## Investigation flow

1. Iterate over files in `assets/` directory to measure sizes.
2. Flag any unoptimized image formats or oversized files.
3. Verify that codebase files use optimized image rendering components instead of base React Native inputs.
4. Compare bundle properties against rules inside `perf-budgets.json`.

## Standard command paths

### Feature-scoped run

```bash
node .agents/skills/bundle-and-asset-audit/scripts/run_bundle_asset_audit.js --output=.tmp/bundle-asset/report.json
```

### Patch-scoped run

```bash
node .agents/skills/bundle-and-asset-audit/scripts/run_bundle_asset_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/bundle-asset/report-patch.json
```

## Inputs this skill expects

- `assets/**`
- `metro.config.js`
- `perf-budgets.json`

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- Primary entrypoint: `.agents/skills/bundle-and-asset-audit/scripts/run_bundle_asset_audit.js`

## Repo-specific triage questions

- are there images in `assets/` exceeding 500KB?
- does the application import `Image` directly from `react-native` instead of using `expo-image` or `CachedImage` wrappers?
- does `metro.config.js` enable modern unstable package exports?

## Manual verification after fixes

- run `npx expo export` or local production build to check output bundle sizes
- verify image assets scale and cache properly on client screens

## Boundaries and false-positive guards

- ignore large size warnings for developer-only mockup assets if they are excluded from production release packaging
- ignore standard system splash screens or configuration icons if their size cannot be optimized further

## Follow-up skill chain

- `performance-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

Use `references/skill-contract.json` for machine-readable metadata and `references/operating-playbook.md` for human operating guidelines.


## CLI Options and Suppressions

This skill supports the following CLI options:
- `--root`: Specify the root folder of the project to audit.
- `--changed-files`: CSV list of changed files for patch-scoped audits.
- `--changed-files-file`: Path to a file containing a list of changed files.
- `--suppressions`: Path to a JSON file containing governed suppressions ledger.
- `--strict-suppressions`: Set to true to enforce strict suppressions matching.

Companions:
- Machine-readable contract: [skill-contract.json](references/skill-contract.json)
- Human operating playbook: [operating-playbook.md](references/operating-playbook.md)

## References

- `references/checklist.md`
- `references/rules.md`
- `references/rule-catalog.json`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
