# CLAUDE.md

Actionable rules for Claude Code and other coding agents working in the **Expo Local-First Starter Kit**. This file operationalizes `AGENTS.md`; it does not replace it.

> Source of truth: `AGENTS.md` + `.agents/skills/**`. The `.claude/skills/**` folder is generated. Do not hand-edit generated Claude skill wrappers.

## Architecture in one breath

React Native / Expo SDK 52, TypeScript, local-first/offline-first:

```text
React screens/hooks → repositories/services → PowerSync local SQLite → PowerSync sync → Supabase/Postgres
```

Supabase is the sync/backend boundary, not the normal client CRUD path.

## Golden rules

### Local-first data

- ✅ Read with `useQuery` from `@powersync/react` and local-first repositories/hooks.
- ✅ Write with `powersync.execute(...)` or existing repository abstractions.
- ✅ Generate IDs client-side before local writes.
- ✅ Bind SQL values as parameters.
- ✅ Validate dynamic SQL identifiers with `validateColumnName` or an explicit allowlist.
- ❌ Do not use direct `supabase.from(...).insert/update/delete/select` for app feature CRUD.
- ❌ Do not import PowerSync hooks from `@powersync/react-native`.

### Schema, migrations, and sync

- ✅ Keep `database/schema.ts`, `database/schemas/**`, Supabase migrations, and `database/sync-rules/sync-rules.yaml` aligned.
- ✅ Prefer additive migrations with compatibility windows for offline clients.
- ❌ Do not use destructive live-table migrations (`DROP`, `TRUNCATE`, broad `RENAME`) without an explicit staged plan.

### UI and design system

- ✅ Use `design-system-v2` components and Screen shell primitives.
- ✅ Use `useTheme()` tokens for colors, space, radii, typography, shadows, and state colors.
- ✅ Preserve accessibility labels, roles, focus order, text scaling, and touch target size.
- ❌ Do not hardcode raw hex colors, magic spacing, radii, or font-size values inside app components.

### i18n

- ✅ Use `useTranslation()` for all user-facing copy.
- ✅ Keep locale files in parity: `en`, `tr`, `es`, `ar`, `fr`, `de`.
- ✅ Review RTL behavior for Arabic.
- ❌ Do not inline display strings in components, alerts, empty states, validation messages, notifications, or tests that assert UI copy without translation keys.

### Security, privacy, and observability

- ✅ Keep secrets in environment/CI secret stores, never committed source.
- ✅ Keep service-role operations server-side only.
- ✅ Enforce Supabase RLS/storage least privilege.
- ✅ Use `shared/logger` / observability wrappers with sensitive-field redaction.
- ❌ Do not log tokens, sessions, passwords, auth headers, service keys, or raw PII payloads.

## Commands

| Task              | Command                                                             |
| ----------------- | ------------------------------------------------------------------- |
| Start app         | `npm run start` / `npm run ios` / `npm run android` / `npm run web` |
| Lint              | `npm run lint` / `npm run lint:fix`                                 |
| Types             | `npm run typecheck`                                                 |
| Tests             | `npm test` / `npm run test:coverage`                                |
| Format            | `npm run format` / `npm run format:check`                           |
| i18n parity       | `npm run i18n:check`                                                |
| Bundle/perf       | `npm run perf:check`                                                |
| Schema docs       | `npm run db:generate-docs` then `npm run verify:docs`               |
| Skills validation | `node .agents/skills/tests/validate_skill_suite.js --root .`        |

## Audit suite workflow

```bash
# Save stable patch scope
git diff --name-only > .tmp/changed-files.txt

# Auto-select relevant audits
node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js \
  --dirs=features/tasks --changed-files-file=.tmp/changed-files.txt \
  --output=.tmp/audit/triage.json --work-dir=.tmp/audit/artifacts

# Feature release gate
node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js \
  --feature=tasks --run-audits --run-sync-audit --output=.tmp/audit/readiness.json
```

Use specific skills for specialized changes:

- Supabase RLS/storage/privacy and other security-sensitive changes: `feature-security-audit`, `secrets-and-env-audit`
- Schema/migration/sync changes: `migration-safety-audit`, `offline-sync-audit`, `data-integrity-audit`
- Dependency/release prep: `dependency-health-audit`, `bundle-and-asset-audit`
- AI rules / `.claude` / `.agents` changes: regenerate the Claude mirror and run `node .agents/skills/tests/validate_skill_suite.js --root .`

## Pre-PR checklist

- [ ] Read the selected skill's `references/skill-contract.json` and `references/operating-playbook.md`.
- [ ] Relevant patch-scoped audits are clean or have governed suppressions.
- [ ] `npm run lint` and `npm run typecheck` pass.
- [ ] `npm test` passes; changed logic has tests.
- [ ] `npm run i18n:check` passes for copy changes.
- [ ] `npm run verify:docs` passes for docs/command changes.
- [ ] No secrets, hardcoded copy, hardcoded theme values, direct Supabase CRUD, or schema/sync drift introduced.
- [ ] `.claude/skills/**` regenerated if `.agents/skills/**` changed.
