# Bundle & Asset Audit

This skill provides automated static scanning of media files, font assets, and bundler configurations to maintain lightweight application binaries and optimized image loading times.

## Key Checks

- **Oversized Assets (`BNDL-AST-001`)**: Flags any asset files (e.g., PNG, JPEG) exceeding target size thresholds (e.g. 500KB).
- **Suboptimal Image Component (`BNDL-AST-002`)**: Scans client source files for direct imports of the slow `Image` component from `react-native` instead of using `expo-image` or custom wrappers like `CachedImage`.
- **Budget Violations (`BNDL-AST-003`)**: Validates that individual files do not violate size policies configured in `perf-budgets.json`.
- **Metro Bundler Setup (`BNDL-AST-004`)**: Ensures `metro.config.js` is optimized for modern asset resolving, SVG integration, or package exports.

## Usage

Run the auditor via Node CLI:

```bash
node .agents/skills/bundle-and-asset-audit/scripts/run_bundle_asset_audit.js --output=.tmp/bundle-asset/report.json
```

## Companions

- `references/skill-contract.json`
- `references/operating-playbook.md`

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
