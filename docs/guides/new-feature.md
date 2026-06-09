# Build a New Feature

This guide shows the expected path for adding a new feature to the starter kit.
Use `features/tasks/` as the main example.

## Example feature idea

Imagine you want to add a simple **Notes** feature.

## Step 1: create the feature folder

```text
features/notes/
```

Recommended structure:

```text
features/notes/
├── components/
├── hooks/
├── screens/
├── services/
└── types.ts
```

## Step 2: add the local data shape

Add or update the client schema in the database layer.

Look at:

```text
database/schema.ts
database/schemas/
```

Keep the shape simple and explicit. Prefer generated IDs before local writes so
the app can work offline.

## Step 3: add a Supabase migration

Add the matching PostgreSQL table in:

```text
supabase/migrations/
```

Use additive changes when possible. Avoid destructive changes such as dropping
or renaming live columns without a compatibility plan.

## Step 4: update PowerSync sync rules

If the feature should sync, update:

```text
database/sync-rules/sync-rules.yaml
```

The client schema, Supabase table, and sync rules should describe the same data.

## Step 5: read and write locally

Feature code should use the local-first path:

- read with PowerSync hooks,
- write through local repositories or `powersync.execute(...)`,
- let sync happen in the background.

Do not make normal feature screens depend on direct Supabase CRUD calls.

## Step 6: add UI with the design system

Use:

```text
design-system-v2/
```

Do not create one-off colors, spacing, or visual styles inside the feature when
the design system already owns them.

## Step 7: add translations

User-facing text should go through the localization files:

```text
localization/translations/en
localization/translations/tr
localization/translations/es
localization/translations/ar
```

Keep all four languages in sync.

## Step 8: add tests

Add focused tests under:

```text
__tests__/
```

Start with:

- data validation,
- repository behavior,
- screen happy path,
- important edge cases.

## Step 9: run checks

```bash
npm run lint
npm run typecheck
npm test
npm run i18n:check
npm run verify:docs
```

For data or sync changes, also run the relevant `.agents/skills` audit.
