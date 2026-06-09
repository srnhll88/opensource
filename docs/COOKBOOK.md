# Developer Cookbook

> Practical recipes for extending and building applications using the Expo Local-First Starter Kit.

---

## Recipe 1: Add a New Feature in 15 Minutes

### Step 1: Scaffold Feature Layout

Run the interactive scaffolding tool:

```bash
node scripts/create-feature.js
```

Provide the name (e.g. `Tasks`) and tables (e.g. `tasks`).

### Step 2: Apply the Migration

Inspect the SQL generated at `supabase/migrations/` and run the reset CLI to apply it locally:

```bash
node scripts/reset-db.js
```

### Step 3: Register PowerSync Schema

Create `database/schemas/tasks.schema.ts` defining your tables, then export them in `database/schema.ts` to hook up automated SQLite sync.

---

## Recipe 2: Create a Custom Design System Theme

Themes are located in `design-system-v2/theme/themes.ts`.

1. Define a seed hex color (e.g. `#673ab7`).
2. Utilize the Color Science helper to generate tone scales and surface contrast matrices:

   ```typescript
   import { generateColorsFromSeed } from '../tokens/colorScience';

   export const purpleTheme = {
     dark: false,
     colors: generateColorsFromSeed('#673ab7', { isDark: false }),
   };
   ```

3. Register the theme object within `ThemeProvider.tsx`.

---

## Recipe 3: Add a New Database Table with Sync

When introducing sync for a new table:

1. Write the SQL schema change:
   ```sql
   CREATE TABLE public.user_hobbies (
       id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
       user_id UUID REFERENCES auth.users(id) NOT NULL,
       title TEXT NOT NULL
   );
   ALTER TABLE public.user_hobbies ENABLE ROW LEVEL SECURITY;
   ```
2. Enable full replica identity for updates/deletions:
   ```sql
   ALTER TABLE public.user_hobbies REPLICA IDENTITY FULL;
   ```
3. Set RLS policy so users only see their own records.
4. Add user bucket rules to `database/sync-rules/sync-rules.yaml`:
   ```yaml
   bucket_definitions:
     user_bucket:
       parameters: select auth.uid() as user_id
       data_buckets:
         - select * from user_hobbies where user_id = bucket.user_id
   ```

---

## Recipe 4: Implement Push Notifications for a Feature

1. Open `notifications/templates/NotificationTemplates.ts`.
2. Add your templates matching namespaces:
   ```typescript
   export const TASKS_TEMPLATES = {
     task_reminder: {
       title: 'Task Pending',
       body: 'Keep your momentum going!',
       sound: 'default',
       action: 'open_tasks',
     },
   };
   ```
3. Dispatch from your React hook or page:

   ```typescript
   import { useNotifications } from '@notifications/context/NotificationContext';

   const { scheduleLocalAlert } = useNotifications();
   scheduleLocalAlert('TASKS_TEMPLATES.task_reminder', { delaySeconds: 3600 });
   ```

---

## Recipe 5: Maintain Supported Languages

This starter currently supports `en`, `tr`, `es`, and `ar`.

1. Update the existing locale files under `localization/translations/{en,tr,es,ar}/`.
2. Keep every namespace/key in parity across all four locales.
3. Check RTL layout behavior when Arabic (`ar`) copy or UI structure changes:
   ```typescript
   export const SUPPORTED_LANGUAGES = ['en', 'tr', 'es', 'ar'];
   ```

---

## Recipe 6: Deploy to Production with EAS

1. Install EAS CLI globally:
   ```bash
   npm install -g eas-cli
   ```
2. Authenticate:
   ```bash
   eas login
   ```
3. Initialize Expo EAS configuration:
   ```bash
   eas project:init
   ```
4. Build for release:
   ```bash
   eas build --platform all --profile production
   ```

<!-- V4_SCHEMA_DOC_VERIFICATION -->

## Schema documentation verification

When database schema, migrations, or PowerSync sync rules change, regenerate and verify documentation before merging:

```bash
npm run db:generate-docs
npm run verify:docs
```
