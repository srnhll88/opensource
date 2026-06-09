# bundle-and-asset-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [BNDL-AST-001] Oversized static asset detected in assets directory.
  - Expected fix: Compress or optimize the image (e.g. converting to webp or using tinypng) to keep binary size small.
- [BNDL-AST-003] Asset file size exceeds configured perf-budgets.json threshold.
  - Expected fix: Reduce asset size or adjust budget limitations inside perf-budgets.json.

## Warning review

- [BNDL-AST-002] Direct import of basic react-native Image component.
  - Expected fix: Use expo-image or a CachedImage custom wrapper to enable faster rendering and caching.
- [BNDL-AST-004] Metro config does not enable modern resolver flags.
  - Expected fix: Configure unstable_enablePackageExports to true inside metro.config.js for package resolution compliance.

