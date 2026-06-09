# Supabase Setup

Supabase gives the starter kit a PostgreSQL database, authentication, storage,
and server-side edge functions.

## Option A: local Supabase

Use this when you want to test everything on your machine.

```bash
npx supabase start
npm run db:reset
```

Supabase Studio usually opens at:

```text
http://127.0.0.1:54323
```

Local API values are usually:

```text
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
```

Copy the local anon key printed by the Supabase CLI into `.env`.

## Option B: hosted Supabase

Use this when you want a cloud project.

1. Go to <https://supabase.com/dashboard>.
2. Create a new project.
3. Open **Project Settings → API**.
4. Copy:
   - Project URL
   - anon public key
5. Put them in `.env`.

## Database migrations

Migrations live in:

```text
supabase/migrations/
```

Run them locally with:

```bash
npm run db:reset
```

## Row-level security

This starter expects Supabase Row Level Security to be enabled. In simple terms:

- each user can only read their own data,
- private tables are protected by policies,
- service-role keys stay outside the mobile app.

## Edge functions

Notification-related functions live in:

```text
supabase/functions/
```

Current examples:

- `send-batch-notifications`
- `send-daily-digest`
- `send-weekly-digest`

Use these as examples for server-owned work that should not run directly inside
the mobile app.
