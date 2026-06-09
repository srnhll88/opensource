# AGENTS.md — `.agents/skills`

Instructions for any AI agent (Codex, Claude Code, Cursor, Gemini, etc.) operating inside this repo's audit skill suite.

## What this suite is

A repo-aware set of **deterministic static audit scanners**, **feature gates**, and **reference skills** for the Expo Local-First Starter Kit (React Native / Expo SDK 52, PowerSync + Supabase + SQLite, `design-system-v2`). Every skill is grounded in the **real** tree: `features/tasks`, `auth/`, `notifications/`, `database/`, `design-system-v2/`, `localization/translations/{ar,en,es,tr}`, `.maestro/`, `.github/workflows/`. See `REPO_CONTEXT.md` and `REPO_HOTSPOTS_BY_SKILL.md`.

Skills are the **single source of truth**. The Claude Code mirror under `.claude/skills/**` is generated from this suite and must never be hand-edited.

## Operating rules

1. Always run skills from the repo root: `node .agents/skills/<skill>/scripts/<entry>.js`.
2. Pick the skill with `SKILL_SELECTION_MATRIX.md`; read its `references/operating-playbook.md` and `references/skill-contract.json` **before** running.
3. Prefer patch scope: pass `--changed-files=<csv>` or `--changed-files-file=<path>` and keep that scope stable across reruns.
4. Exit codes: `0` = clean, `2` = completed with merge-blocking findings, `1` = real failure. Never "fix" a `2` by weakening a rule.
5. Never re-introduce fictional paths (`games/`, `server/`, `ui_latest/`, `shared/templates/`, extra features). The canonical feature is `tasks`.
6. Rule catalogs (`references/rule-catalog.json`, `rules.md`, `checklist.md`) are **generated**. Edit rules in the scanner script, then run `node .agents/skills/tests/sync_rule_catalogs.js --root . --write`.
7. Governed exceptions go through a suppression ledger (`--suppressions=<path>`, `--strict-suppressions`), never by deleting rules.
8. After any change, the definition of done below must pass.

## Skill catalog (23 skills)

### Scanners (executable, emit JSON + Markdown + SARIF)

| Skill | Audits | Primary trigger |
|---|---|---|
| `accessibility-audit` | a11y roles, labels, focus order, touch targets | UI/screen changes |
| `bundle-and-asset-audit` | bundle size, unused/oversized assets, import cost | perf/release prep |
| `ci-workflow-audit` | required CI gates, action SHA pinning, secret leakage, least-privilege | `.github/workflows/**` changes |
| `data-integrity-audit` | local-first writes, optimistic updates, conflict handling | data/CRUD changes |
| `dependency-health-audit` | outdated/risky deps, duplicate/unused packages | `package.json` changes |
| `design-system-compat-auditor` | hardcoded theme values vs `design-system-v2` tokens | component/style changes |
| `expo-config-audit` | `app.json`/`eas.json` permissions, schemes, updates | native config changes |
| `feature-deep-audit` | cross-cutting deep scan of a whole feature | large feature work |
| `feature-security-audit` | feature-level security + migration/sync parity | security-sensitive changes |
| `i18n-audit` | hardcoded copy, missing keys, locale parity (ar/en/es/tr) | copy/locale changes |
| `migration-safety-audit` | client↔sync-rules parity, destructive/breaking SQL | schema/migration changes |
| `navigation-deeplink-audit` | route/deep-link config and handler coverage | navigation changes |
| `observability-coverage-audit` | logging, error capture, breadcrumb coverage | reliability work |
| `offline-sync-audit` | PowerSync usage, queueing, retry/conflict logic | sync changes |
| `performance-audit` | re-renders, list virtualization, expensive work | perf work |
| `push-notification-audit` | token lifecycle, queue, permission flows | notifications changes |
| `secrets-and-env-audit` | leaked secrets, unsafe env usage | any change touching env/keys |
| `testing-quality-audit` | test presence, coverage gaps, mock hygiene | test/quality work |

### Feature gates / orchestration

| Skill | Role |
|---|---|
| `audit-triage-orchestrator` | runs the right scanners for a change set and aggregates results |
| `feature-ship-readiness` | release gate that runs audits + sync checks for a feature |
| `screen-system-migrator` | migrates screens onto the `design-system-v2` Screen system |

### Reference skills (guidance only, no executable scanner)

| Skill | Role |
|---|---|
| `maestro-skill` | how to author/run Maestro E2E flows under `.maestro/` |
| `supabase-powersync-data-layer` | canonical data-layer rules (PowerSync + Supabase + SQLite) |

## Writing a new skill (recipe)

1. **Scaffold** `.agents/skills/<id>/` with: `SKILL.md` (frontmatter `name: <id>`), `README.md`, `agents/openai.yaml`, `scripts/run_<id>.js`, `references/{operating-playbook.md,skill-contract.json}`.
2. **Implement the scanner** by cloning a simple scanner (e.g. `expo-config-audit` or `ci-workflow-audit`). Use `_shared/audit_toolkit` (`parseCommonArgsWithRoot`, `readText`, `lineOfIndex`, `relativeToRoot`, `writeAuditArtifacts`, `printSummary`). Define a `RULES` array of object literals, each with `ruleId` (format `^[A-Z][A-Z0-9-]*-[A-Z0-9-]+-\d{3}$`), `severity`, `category`, `message`, `remediation`, `confidence`. Push findings with the same `ruleId`s.
3. **Doc contract**: `README.md` and `SKILL.md` must each mention the primary script path, `--root`, `--changed-files`, `--suppressions`, `--strict-suppressions`, the words JSON/Markdown/SARIF, and both `references/skill-contract.json` and `references/operating-playbook.md`.
4. **Register** in `SUITE_MANIFEST.json`, `COMMAND_CATALOG.json`, and `SKILL_CONTRACT_INDEX.json` (clone an existing scanner entry; keep `primaryScript`, `skillContractPath`, `operatingPlaybookPath` consistent across all three).
5. **Generate** `references/{rule-catalog.json,rules.md,checklist.md}` via `node .agents/skills/tests/sync_rule_catalogs.js --root . --write`.
6. **Mirror** to Claude: `node .agents/skills/_tools/build-claude-skills.mjs --root .`.
7. **Validate**: run the full validator and confirm it is green.

## Definition of done

```bash
node .agents/skills/tests/sync_rule_catalogs.js --root . --check
node .agents/skills/_tools/build-claude-skills.mjs --root .
node .agents/skills/tests/validate_skill_suite.js --root .
```

The validator must exit `0` with no `suite-manifest`, `rule-catalog-sync`, `doc-contracts`, `fixture-contracts`, or `command-catalog` failures.
