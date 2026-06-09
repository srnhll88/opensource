# GitHub AI Agent Instructions

Repo-scoped GitHub/Copilot guidance. The canonical contract is root `AGENTS.md` and `CLAUDE.md`; this file summarizes it for GitHub-hosted agents.

## Objective

Enterprise-grade offline-first React Native + Expo starter kit using PowerSync/local SQLite with Supabase/Postgres sync.

## Core paths

- `auth/` — authentication screens, services, validators, stores, and navigation.
- `database/` — PowerSync configuration, schemas, migrations helpers, sync rules, SQL safety utilities.
- `design-system-v2/` — themed components, tokens, Screen system, accessibility primitives.
- `features/tasks/` — canonical feature implementation.
- `notifications/` — notification preferences, queueing, push/local notification flows.
- `localization/translations/{en,tr,es,ar,fr,de}/` — all supported locales; `ar` needs RTL review.
- `supabase/` — migrations, RLS/storage policy SQL, edge functions, local Supabase config.
- `.agents/skills/` — deterministic audit suite and canonical skill definitions.

## Required constraints

1. App feature CRUD must go through PowerSync/local SQLite, not direct Supabase CRUD.
2. Dynamic SQL identifiers require validation/allowlists; values must be bound parameters.
3. Schema, migrations, and sync rules must remain in parity.
4. UI must use `design-system-v2` tokens/components and accessibility patterns.
5. User-facing text must use i18n keys and all six locales: `en`, `tr`, `es`, `ar`, `fr`, `de`.
6. Secrets and service-role keys must never appear in client code or committed files.
7. `.claude/skills/**` is generated from `.agents/skills/**`; do not hand-edit generated wrappers.

## Verification

Before finalizing a PR, run the relevant `.agents/skills` audit plus:

```bash
npm run lint
npm run typecheck
npm test
npm run i18n:check
npm run verify:docs
```

Use patch-scoped audits with `git diff --name-only > .tmp/changed-files.txt` when possible.
