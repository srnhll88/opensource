# PowerSync Setup

PowerSync keeps the local SQLite database on the phone in sync with Supabase.

## Why PowerSync is used

Without PowerSync, the app would need the network for most data operations.
With PowerSync:

- the app can read data instantly from local SQLite,
- users can keep working offline,
- changes sync later when the network returns,
- the UI feels fast because it does not wait for every server request.

## What you need

1. A Supabase project.
2. A PowerSync account and instance.
3. A PowerSync URL copied into `.env`.

```text
EXPO_PUBLIC_POWERSYNC_URL=https://your-instance.powersync.journeyapps.com
```

## Sync rules

PowerSync needs rules that describe which rows should sync to which users.
This repo keeps those rules here:

```text
database/sync-rules/sync-rules.yaml
```

When you add a new synced table, update the sync rules too.

## Local-first rule

Feature screens should normally:

1. read from local SQLite through PowerSync hooks,
2. write through local repositories or `powersync.execute(...)`,
3. let PowerSync handle background sync.

Avoid direct app CRUD calls like `supabase.from(...).insert(...)` in normal
feature screens. Supabase is the backend boundary; PowerSync is the app data path.

## Quick health check

After setup, create or edit a task while offline, then reconnect. The change
should appear after sync finishes.
