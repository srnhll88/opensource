# agent-instruction-integrity-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [AGT-INT-001] Claude wrapper references a non-existent skill generator path.
  - Expected fix: Use .agents/skills/_tools/build-claude-skills.mjs and regenerate Claude skills.
- [AGT-INT-002] Instruction surface does not preserve the canonical en/tr/es/ar locale contract.
  - Expected fix: Update the instruction file to mention all four supported locales.
- [AGT-INT-004] Claude skill mirror appears to be hand-edited or missing canonical source warning.
  - Expected fix: Regenerate .claude/skills from .agents/skills.

## Warning review

- [AGT-INT-003] Instruction surface contains stale absolute file:// paths or non-portable local paths.
  - Expected fix: Use repo-relative paths only.
- [AGT-INT-005] Instruction references absent legacy folders.
  - Expected fix: Remove fictional path claims and ground guidance in the current repo tree.

