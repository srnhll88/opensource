# Adding Features and Modules

This starter kit features a modular architecture designed to keep features isolated, clean, and easily maintainable. This document outlines the folder structure and integration steps for building new features.

---

## 🏗️ Feature Folder Structure

When building a new feature (e.g., a "Tasks" module), it is recommended to organize it within a self-contained feature directory. A typical feature structure might look like this:

```
features/tasks/
├── components/          # Reusable UI elements for this feature
├── screens/             # Screen components (e.g., TaskListScreen)
├── hooks/               # Custom hooks for querying & mutating data
├── stores/              # Zustand stores if local-only state management is needed
├── services/            # Custom service layers or APIs
└── types.ts             # TypeScript definitions
```

---

## 🗄️ Adding a Custom Database Schema

If your feature requires offline-first SQLite synchronization, you will need to register a schema:

1. Create a schema file under `database/schemas/tasks.schema.ts` defining your table using the PowerSync `Table` class:

   ```typescript
   import { Table, column } from '@powersync/common';

   export const tasks = new Table({
     title: column.text,
     is_completed: column.integer,
     due_date: column.text,
     user_id: column.text,
   });
   ```

2. Import and register your new schema inside [database/schema.ts](../database/schema.ts) in the `AppSchema` registry:

   ```typescript
   import { tasks } from './schemas/tasks.schema';

   export const AppSchema = new Schema({
     // ... core tables
     tasks,
   });
   ```

3. Write a Supabase database migration under `supabase/migrations/` to create the corresponding PostgreSQL table.
4. Update the PowerSync Sync Rules on the PowerSync dashboard (or `sync-rules.yaml`) to define how this table synchronizes.

---

## 🌍 Implementing Translation Keys

Keep feature-specific copy clean and internationalized:

1. Open the English translation catalog `localization/translations/en/common.json` (or create a dedicated translation namespace file if needed).
2. Add your feature namespaces and keys.
3. Keep the Turkish locale (`localization/translations/tr/`) in parity to prevent missing locale fallbacks.

---

## 🗺️ Wiring Up Navigation

To expose your new screens in the router:

1. Add a route parameter definition to `MainStackParamList` in `auth/navigation/MainNavigator.tsx`.
2. Add the corresponding `<Stack.Screen>` to the navigator.
3. Use the `useNavigation` hook with appropriate types to navigate to your screens.

<!-- V4_SCHEMA_DOC_VERIFICATION -->

## Schema documentation verification

When database schema, migrations, or PowerSync sync rules change, regenerate and verify documentation before merging:

```bash
npm run db:generate-docs
npm run verify:docs
```
