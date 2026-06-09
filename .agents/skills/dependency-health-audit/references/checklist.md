# dependency-health-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [DEP-HLTH-001] Unpinned dependency version (declared as * or latest) in package.json.
  - Expected fix: Pin the package version to a stable release to ensure deterministic builds.
- [DEP-HLTH-003] Copyleft dependency violating project compliance policy.
  - Expected fix: Avoid copyleft licensed dependencies (GPL, AGPL) unless explicitly approved.

## Warning review

- [DEP-HLTH-002] Duplicate dependency declaration in both dependencies and devDependencies.
  - Expected fix: Remove the package from one of the lists to prevent caching or lockfile resolution conflicts.

