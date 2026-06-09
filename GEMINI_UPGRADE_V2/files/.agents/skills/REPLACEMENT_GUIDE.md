# Replacement / Upgrade Guide

## Safe steps

1. Back up your current `.agents/skills/` folder.
2. Replace it with this re-grounded suite.
3. From the repo root, run `node .agents/skills/tests/validate_skill_suite.js --root <repo-root>` and confirm it is green.
4. Point any CI hooks or aliases at the direct `node .agents/skills/...` entry points.
5. If you maintain wrappers, read `SUITE_MANIFEST.json`, `COMMAND_CATALOG.json`, and `SKILL_CONTRACT_INDEX.json` instead of hard-coding script paths or exit codes.
6. For any selected skill, load both `references/skill-contract.json` and `references/operating-playbook.md` before changing code.
7. For UI / screen migration work, treat `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md` and `design-system-v2/components/screen/index.ts` as the source of truth.

## Notes

- This suite is grounded in the real repo (see `REPO_CONTEXT.md`). It does not assume `games/`, `gamesnew/`, `server/`, `ui_latest/`, or `shared/templates/`.
- UI policy lives in `docs/DESIGN_SYSTEM.md`. The `.ui-audit-config.json` / `.ui-baseline.json` files are optional; the design-system audit applies built-in defaults when they are absent.
- Some audits intentionally return `exit=2` when they find blockers. That is expected behavior, not a crash.
- A Claude Code mirror of this suite is generated under `.claude/skills/`; regenerate it with `node .agents/skills/_tools/build-claude-skills.mjs` if you add or rename skills.
