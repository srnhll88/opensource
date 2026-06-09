# Skills Suite Maintenance Guide

This guide replaces older bundle-specific replacement/validation notes. Use it for maintaining the canonical `.agents/skills` suite and generated `.claude/skills` mirror.

## Source of truth

- Canonical skill sources: `.agents/skills/**`
- Generated Claude wrappers: `.claude/skills/**`
- Manifests/catalogs: `.agents/skills/SUITE_MANIFEST.json`, `COMMAND_CATALOG.json`, `SKILL_CONTRACT_INDEX.json`
- Repo context: `.agents/skills/REPO_CONTEXT.md`, `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md`

## After changing any skill

```bash
node .agents/skills/tests/sync_rule_catalogs.js --root . --write
node .agents/skills/_tools/build-claude-skills.mjs --root .
node .agents/skills/tests/validate_skill_suite.js --root .
```

## After changing docs or command examples

```bash
node .agents/skills/docs-contract-audit/scripts/run_docs_contract_audit.js --root . --output=.tmp/docs-contract.json
npm run verify:docs
```

## After changing AI instructions or generated agent surfaces

```bash
node .agents/skills/agent-instruction-integrity-audit/scripts/run_agent_instruction_integrity_audit.js --root . --output=.tmp/agent-instructions.json
node .agents/skills/_tools/build-claude-skills.mjs --root .
```

## Validation expectations

- Scanners may return `exit=2` when they successfully find blockers.
- `exit=1` means an invocation/runtime failure and must be fixed.
- Do not weaken a rule to pass validation. Fix code/docs or use a governed suppression with owner, reason, scope, and expiry.

## Safe cleanup policy

Delete bundle-specific or stale docs when their useful guidance is superseded by current canonical files. Keep:

- `AGENTS.md`
- `README.md`
- `OPERATIONAL_CONTRACTS.md`
- `SKILL_SELECTION_MATRIX.md`
- `END_TO_END_WORKFLOWS.md`
- `REPORT_CONSUMPTION_GUIDE.md`
- `REPO_CONTEXT.md`
- `REPO_HOTSPOTS_BY_SKILL.md`
- `MAINTENANCE_GUIDE.md`

Remove or avoid reintroducing stale historical docs that claim old skill counts, old app roots, or absent paths.
