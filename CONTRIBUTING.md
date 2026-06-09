# Contributing to Expo Local-First Starter Kit

Thank you for helping improve this starter kit. This guide is written for both
first-time contributors and experienced maintainers.

## Start here

1. Read the [Code of Conduct](CODE_OF_CONDUCT.md).
2. Read the setup guide: [docs/setup/environment.md](docs/setup/environment.md).
3. Pick a small issue from [docs/guides/good-first-issues.md](docs/guides/good-first-issues.md).
4. Open a pull request when your change is ready.

## Local setup

```bash
git clone https://github.com/srnhll88/opensource.git
cd opensource
npm run setup
npm run start
```

Manual setup:

```bash
npm install
cp .env.example .env
npm run start
```

For Supabase and PowerSync setup, see:

- [Supabase setup](docs/setup/supabase.md)
- [PowerSync setup](docs/setup/powersync.md)
- [Environment setup](docs/setup/environment.md)

## Project map

| Path                         | What it contains                                        |
| ---------------------------- | ------------------------------------------------------- |
| `auth/`                      | authentication flows and auth services                  |
| `database/`                  | PowerSync, local SQLite schema, sync rules, SQL helpers |
| `design-system-v2/`          | reusable UI components and theme tokens                 |
| `features/tasks/`            | canonical example feature                               |
| `localization/translations/` | English, Turkish, Spanish, Arabic translations          |
| `notifications/`             | notification services, templates, queueing, preferences |
| `supabase/`                  | migrations, local config, edge functions                |
| `.agents/skills/`            | deterministic audit skills for agents and maintainers   |

## How to make your first PR

1. Create a branch:

   ```bash
   git checkout -b docs/my-first-fix
   ```

2. Make a small change.
3. Run the checks that match your change.
4. Commit using Conventional Commits:

   ```bash
   git commit -m "docs: fix setup typo"
   ```

5. Push and open a pull request.

## Commit style

Use this format:

```text
type(scope): short description
```

Examples:

- `docs: add Supabase setup guide`
- `fix(sync): handle reconnect state`
- `test(notifications): cover token validation`
- `ci: update dependency review workflow`

Common types:

- `docs`
- `fix`
- `feat`
- `test`
- `ci`
- `chore`
- `refactor`
- `perf`

## Required checks

Run these before opening a PR:

```bash
npm run lint
npm run typecheck
npm test
npm run verify:docs
```

If you change translations:

```bash
npm run i18n:check
```

If you change bundle/performance-sensitive code:

```bash
npm run perf:check
```

If you change data, sync, security, UI, or CI behavior, run the relevant audit
skill from `.agents/skills/`.

## Feature rules

When adding a feature:

- use `features/tasks/` as the main reference,
- read and write app data through PowerSync/local SQLite,
- do not use direct Supabase CRUD in normal app screens,
- keep schema, migrations, and sync rules aligned,
- use `design-system-v2` components and theme tokens,
- put user-facing text in all four locale folders,
- add tests for the main happy path and important edge cases.

See [docs/guides/new-feature.md](docs/guides/new-feature.md) for a step-by-step guide.

## Documentation rules

Good documentation is part of the product.

- Keep language simple.
- Prefer short examples.
- Link to existing docs instead of duplicating large sections.
- Keep command examples accurate.
- Run `npm run verify:docs` after editing docs.

## Pull request checklist

Before asking for review:

- [ ] The change is small and focused.
- [ ] Tests or docs were added when useful.
- [ ] `npm run lint` passes.
- [ ] `npm run typecheck` passes.
- [ ] `npm test` passes.
- [ ] `npm run verify:docs` passes for docs changes.
- [ ] `npm run i18n:check` passes for translation changes.
- [ ] No secrets or private data were committed.
