# Skills Suite Changelog

## 2026-06 Skill-count truthfulness fix

- Aligned the suite to the **22** skills that actually ship with an executable scanner or reference doc under `.agents/skills/`.
- Removed five catalog/manifest entries that had no implementation (`agent-instruction-integrity-audit`, `ci-workflow-audit`, `docs-contract-audit`, `privacy-rls-storage-audit`, `release-governance-audit`) from `SUITE_MANIFEST.json`, `COMMAND_CATALOG.json`, `SKILL_CONTRACT_INDEX.json`, the selection matrix, hotspots, workflows, and all "23 skills" doc claims.
- Pointed the Claude subagents at the real audits they can actually run (the release-governance and privacy/RLS surfaces are now reviewed via existing scanners plus manual review).

## 2026-06 V4 final hardening

- Added Claude subagents for instruction architecture, security/privacy review, release governance, and product quality.
- Fixed the generated Claude wrapper regeneration command to use `.agents/skills/_tools/build-claude-skills.mjs`.
- Re-grounded `.github` and Copilot instructions in the canonical local-first, four-locale, DSv2 contract.
- Added `MAINTENANCE_GUIDE.md` and removed stale bundle-specific validation/replacement docs from the active suite.
- Cleaned stale `.agents` references to absent task performance files and old game/test-discovery roots.
- Strengthened CODEOWNERS and PR-template quality gates.

## Current validation contract

After skill or instruction changes, run:

```bash
node .agents/skills/tests/sync_rule_catalogs.js --root . --write
node .agents/skills/_tools/build-claude-skills.mjs --root .
node .agents/skills/tests/validate_skill_suite.js --root .
```

`exit=2` from scanners means findings were detected; it is not a crash. Fix findings or document governed suppressions.
