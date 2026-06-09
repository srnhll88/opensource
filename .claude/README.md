# `.claude/` — Claude Code configuration

This folder configures Claude Code for the **Expo Local-First Starter Kit**.

## Source of truth

1. `../AGENTS.md`
2. `../CLAUDE.md`
3. `../.agents/skills/AGENTS.md`
4. `../.agents/skills/**/references/skill-contract.json`

## Contents

- `skills/` — generated wrappers for canonical skills under `.agents/skills/**`. Do not hand-edit.
- `agents/` — Claude subagents for delegated workflows.

## Regenerate generated skills

```bash
node .agents/skills/_tools/build-claude-skills.mjs --root .
```

Then validate:

```bash
node .agents/skills/tests/validate_skill_suite.js --root .
```

## Recommended subagents

- `local-first-reviewer` — offline-first, data-layer, i18n, and design-system review.
- `audit-runner` — runs and aggregates deterministic audit suite outputs.
- `agent-instruction-architect` — maintains `.agents`, `.claude`, and cross-agent instruction integrity.
- `security-privacy-reviewer` — reviews RLS, storage privacy, secrets, PII, and auth boundaries.
- `release-governance-reviewer` — reviews release automation, ownership, dependency update policy, and community health.
- `product-quality-reviewer` — reviews UX quality, accessibility, i18n, tests, and ship readiness holistically.

## Locale contract

All user-facing copy must remain in parity across `en`, `tr`, `es`, and `ar`; Arabic requires RTL review.
