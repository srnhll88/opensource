# bundle-and-asset-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: bundle-and-asset-audit
- Rule count: 4

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| BNDL-AST-001 | error | assets | no | Oversized static asset detected in assets directory. |
| BNDL-AST-002 | warn | assets | no | Direct import of basic react-native Image component. |
| BNDL-AST-003 | error | assets | no | Asset file size exceeds configured perf-budgets.json threshold. |
| BNDL-AST-004 | warn | assets | no | Metro config does not enable modern resolver flags. |

## Rule details

### BNDL-AST-001

- Severity: error
- Category: assets
- Supports fix plan: no
- Source: .agents/skills/bundle-and-asset-audit/scripts/run_bundle_asset_audit.js:22
- Summary: Oversized static asset detected in assets directory.
- Remediation: Compress or optimize the image (e.g. converting to webp or using tinypng) to keep binary size small.

### BNDL-AST-002

- Severity: warn
- Category: assets
- Supports fix plan: no
- Source: .agents/skills/bundle-and-asset-audit/scripts/run_bundle_asset_audit.js:30
- Summary: Direct import of basic react-native Image component.
- Remediation: Use expo-image or a CachedImage custom wrapper to enable faster rendering and caching.

### BNDL-AST-003

- Severity: error
- Category: assets
- Supports fix plan: no
- Source: .agents/skills/bundle-and-asset-audit/scripts/run_bundle_asset_audit.js:38
- Summary: Asset file size exceeds configured perf-budgets.json threshold.
- Remediation: Reduce asset size or adjust budget limitations inside perf-budgets.json.

### BNDL-AST-004

- Severity: warn
- Category: assets
- Supports fix plan: no
- Source: .agents/skills/bundle-and-asset-audit/scripts/run_bundle_asset_audit.js:46
- Summary: Metro config does not enable modern resolver flags.
- Remediation: Configure unstable_enablePackageExports to true inside metro.config.js for package resolution compliance.

