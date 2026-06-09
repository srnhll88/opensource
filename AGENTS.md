# AGENTS.md

Canonical cross-agent operating standard for the **Expo Local-First Starter Kit**. Every AI coding agent (Claude Code, Codex, Cursor, Gemini, Copilot, MCP-driven agents, and future agent runtimes) must follow this file before editing the repo.

This file is the repo-level source of truth. `CLAUDE.md`, `.cursorrules`, `.github/copilot-instructions.md`, and `.claude/` must mirror these rules rather than inventing separate policy.

## Mandatory read order

1. `AGENTS.md` — this cross-agent contract.
2. `CLAUDE.md` — command-oriented implementation rules.
3. `.agents/skills/AGENTS.md` — deterministic audit suite contract.
4. `.agents/skills/SKILL_SELECTION_MATRIX.md` — choose the correct skill before editing.
5. `.agents/skills/REPO_CONTEXT.md` and `.agents/skills/REPO_HOTSPOTS_BY_SKILL.md` — confirm real paths and hotspots.
6. The selected skill's `references/skill-contract.json` and `references/operating-playbook.md`.

## Repo truth snapshot

- App: React Native / Expo SDK 52, TypeScript.
- Data: local SQLite through PowerSync, synchronized to Supabase/Postgres.
- Canonical product feature: `features/tasks/`.
- Other first-class app areas: `auth/`, `notifications/`, `database/`, `design-system-v2/`, `localization/`, `supabase/`, `.maestro/`, `.github/`.
- Locales: `en`, `tr`, `es`, `ar`, `fr`, `de`; Arabic requires RTL verification.
- Generated Claude skills: `.claude/skills/**`; canonical skill sources: `.agents/skills/**`.

Do **not** invent absent paths or legacy app areas such as `games/`, `gamesnew/`, `server/`, `server/src/`, `ui_latest/`, `shared/templates/`, or extra feature folders.

## Non-negotiable invariants

1. **Offline-first by design.** App reads/writes must go through local SQLite + PowerSync. The network is an enhancement, never a prerequisite for core feature behavior.
2. **No direct app CRUD through Supabase.** Do not use `supabase.from(...).insert/update/delete/select` for routine app data paths. Use PowerSync/local repositories and server/edge functions only for intentionally server-owned work.
3. **Schema/sync parity.** Every client table in `database/schema.ts` / `database/schemas/**` must be represented in `database/sync-rules/sync-rules.yaml` where it participates in sync. Migrations must be additive and backward-compatible.
4. **SQL safety.** Bind values as parameters. Dynamic identifiers must be validated with `validateColumnName` or an equivalent allowlist.
5. **No hardcoded user-facing copy.** Use `useTranslation()` and keep `localization/translations/{en,tr,es,ar,fr,de}` in parity.
6. **Design-system discipline.** Use `design-system-v2` components, screen shells, and `useTheme()` tokens. No raw colors, spacing, radii, or font-size constants in UI code unless explicitly part of token definitions.
7. **Security/privacy by default.** Never commit secrets. Keep Supabase service-role keys out of client code. RLS/storage policies must be least-privilege.
8. **Deterministic validation.** Relevant `.agents/skills` audits, lint, typecheck, tests, i18n, and docs verification must pass before work is considered complete.
9. **Generated artifacts are generated.** Do not hand-edit `.claude/skills/**`; update `.agents/skills/**`, then run `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
10. **Findings are signals.** Do not weaken, delete, or bypass audit rules to make a report green. Fix the root cause or create a governed suppression with owner, reason, scope, and expiry.

## Standard change workflow

1. Identify changed surfaces and choose skills with `.agents/skills/SKILL_SELECTION_MATRIX.md`.
2. Read the selected skill contract/playbook.
3. Create a stable patch list:
   ```bash
   git diff --name-only > .tmp/changed-files.txt
   ```
4. Implement the smallest coherent change that follows existing patterns.
5. Run patch-scoped audits first; widen scope only when findings require it.
6. Regenerate derived artifacts when changing skills, generated docs, schema docs, or Claude wrappers.
7. Run final gates and record commands/results in the PR summary.

## Required gates by surface

- Any code change: `npm run lint`, `npm run typecheck`, `npm test`.
- UI/screen change: `design-system-compat-auditor`, `accessibility-audit`, relevant tests, and Maestro if navigation/forms changed.
- Copy/locale change: `i18n-audit`, `npm run i18n:check`, RTL review for `ar`.
- Data/schema/sync change: `migration-safety-audit`, `offline-sync-audit`, `data-integrity-audit`; add `feature-security-audit` when Supabase/RLS/storage is touched.
- Security/env change: `secrets-and-env-audit`, `feature-security-audit`.
- Docs/instruction change: regenerate the Claude mirror (`node .agents/skills/_tools/build-claude-skills.mjs --root .`) and run `node .agents/skills/tests/validate_skill_suite.js --root .`.
- Release/CI/governance change: `dependency-health-audit` as applicable, plus manual review of `.github/**` workflow gates and least-privilege permissions.

## Extending `.agents/skills`

After any skill/rule/catalog change:

```bash
node .agents/skills/tests/sync_rule_catalogs.js --root . --write
node .agents/skills/_tools/build-claude-skills.mjs --root .
node .agents/skills/tests/validate_skill_suite.js --root .
```

## Definition of done

- Relevant audit reports are clean or have justified governed suppressions.
- Lint, typecheck, tests, i18n, and docs verification pass for the touched surface.
- Schema, sync rules, docs, translations, and generated artifacts are updated together.
- Final response/PR summary lists commands run and any residual risks.
