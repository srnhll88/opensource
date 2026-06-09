# Supabase Workspace

This directory contains the Supabase CLI-compatible workspace for the Expo Local-First Starter Kit.

## Purpose

- Maintain Supabase migrations in the standard Supabase directory structure.
- Preserve Edge Functions in their standard locations.
- Enable local development with `supabase start` for a fully self-contained experience.

## Getting Started

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (required for local Supabase)
- [Supabase CLI](https://supabase.com/docs/guides/cli) v1.100+

### Local Development

```bash
# Start local Supabase (Postgres, Auth, Storage, Edge Functions)
supabase start

# Apply all migrations and seed data
supabase db reset --local

# Check migration status
supabase migration list --local

# Stop local Supabase
supabase stop
```

## Migration Rules

- New migration files should be created under `supabase/migrations/<timestamp>_description.sql`.
- Always use `supabase migration new <name>` to create new migrations — do not generate timestamps manually.
- Migrations must be idempotent and replay-safe: use `IF NOT EXISTS`, `CREATE OR REPLACE`, and guard clauses.
- Never use `DROP TABLE ... CASCADE` in migrations — preserve existing production tables.
- RLS policies, triggers, and indexes should be written with replay-safe guards.
- Do not create new `SECURITY DEFINER` functions in the public schema without explicit review.

## Migration Baseline

The baseline migration (`00000000000000_baseline.sql`) contains the complete database schema. Forward migrations build upon this baseline incrementally.

**Local replay verification sequence:**

1. `supabase start`
2. `supabase migration list --local`
3. `supabase db reset --local`

## Edge Functions

Three edge functions are included for backend notification processing:

| Function                   | Purpose                           | Trigger       |
| -------------------------- | --------------------------------- | ------------- |
| `send-batch-notifications` | Process queued push notifications | Cron / manual |
| `send-daily-digest`        | Generate daily activity digests   | Cron          |
| `send-weekly-digest`       | Generate weekly summary reports   | Cron          |

These functions are designed for cron/backend invocation, **not** direct client calls.

### Security

- `verify_jwt = false` is configured for these functions in `config.toml`.
- Since JWT verification is disabled, functions enforce cron secret validation internally.
- Supported secret headers:
  - `x-cron-secret: <secret>`
  - `Authorization: Bearer <secret>`
- Required environment variables:
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - Function-specific secrets: `BATCH_NOTIFICATIONS_CRON_SECRET`, `DAILY_DIGEST_CRON_SECRET`, `WEEKLY_DIGEST_CRON_SECRET`
  - Alternative shared secret: `CRON_SECRET` or `EDGE_FUNCTION_SECRET`

## Notification Infrastructure

- Notification tables and RPCs are included in the baseline migration.
- Digest functions reference the canonical `tasks` table.

## Configuration

- Local Postgres version: `major_version = 17` (matches recommended Supabase version).
- Edge Functions are preserved in `functions/`.
- `seed.sql` is intentionally empty — see the project's seed data documentation for the comprehensive seed engine.

## Important Notes

- Replace the `project_id` in `config.toml` with your own Supabase project identifier.
- Set up your own Supabase project at [supabase.com](https://supabase.com) and link it with `supabase link --project-ref <your-project-ref>`.
- See the root `README.md` for full setup instructions.
