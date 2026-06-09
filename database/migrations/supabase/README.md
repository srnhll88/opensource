# Supabase Migrations

## Folder Structure

```
supabase/
├── README.md           # This file
├── migrations/         # Database migration files
│   └── 00000000000000_baseline.sql   # Baseline schema for core system and tasks
└── config.toml         # Supabase local config
```

## Baseline Migration Summary

The template database consists of the following core schema:

| Table Name                      | Description                                              |
| ------------------------------- | -------------------------------------------------------- |
| `user_profiles`                 | User profile data, settings, and onboarding status.      |
| `push_tokens`                   | Push notification device tokens for Expo.                |
| `notification_queue`            | Notification messages queued for delivery.               |
| `user_notification_preferences` | Channels, quiet hours, and category preference settings. |
| `tasks`                         | Showcase feature table for managing user tasks.          |

## How to Add New Migrations

1. Create a new SQL migration file in the standard Supabase structure.
2. Apply the migration using the Supabase CLI:
   ```bash
   supabase db push
   ```
3. Always make sure to:
   - Enable Row Level Security (RLS) on all tables.
   - Setup appropriate security policies (e.g. restrict to `auth.uid() = user_id`).
   - Enable replica identity (`REPLICA IDENTITY FULL`) on tables synchronized via PowerSync.
   - Register the tables client-side in `database/schema.ts` and write corresponding sync rules in `database/sync-rules/sync-rules.yaml`.
