# Migrating from Firebase (or AsyncStorage) to a local-first PowerSync setup

This guide is for teams moving an existing Expo / React Native app from a
**network-first** data layer (Firebase Firestore / Realtime Database, or a pile
of `AsyncStorage` calls) to the **local-first** architecture this starter uses:

```text
React screens/hooks → repositories → PowerSync local SQLite → PowerSync sync → Supabase/Postgres
```

The mental shift is the important part: instead of the UI awaiting the network,
the UI reads and writes a **local SQLite database** that is always available, and
PowerSync replicates those changes to Supabase in the background.

> This is a conceptual + mechanical guide, not a turnkey script. Every app's data
> model differs, so treat the code blocks as patterns to adapt.

---

## 1. Map the conceptual differences

| Concern              | Firebase / AsyncStorage                              | This starter (local-first)                                   |
| -------------------- | ---------------------------------------------------- | ------------------------------------------------------------ |
| Source of truth (UI) | Remote service; UI awaits network                    | Local SQLite; UI never blocks on the network                 |
| Reads                | `onSnapshot` / `getDoc` / `AsyncStorage.getItem`     | `useQuery` from `@powersync/react`                           |
| Writes               | `setDoc` / `updateDoc` / `AsyncStorage.setItem`      | `powersync.execute(...)` or a repository method              |
| Offline              | Partial / library-specific cache                     | First-class; offline is the default, network is an enhancer  |
| IDs                  | Often server-generated                               | **Client-generated** (e.g. `uuid`) before the local write    |
| Backend              | Firestore documents                                  | Postgres tables + `sync-rules.yaml` + RLS                    |
| Conflict handling    | Last-write-wins per field (Firestore)                | PowerSync upload queue + Postgres constraints                |

Key consequences:

- **Documents become rows.** Denormalized Firestore documents usually need to be
  split into relational tables. Model them in `database/schema.ts`.
- **No more `await` on the happy path.** Reads are reactive (`useQuery`) and
  writes are local and synchronous-feeling; sync happens later.
- **You own the IDs.** Generate them on the client so a record exists locally and
  offline immediately.

---

## 2. Stand up the backend (Supabase)

1. Create a Supabase project and apply the SQL migrations under `supabase/` (see
   the root `README.md` Quick Start for the exact commands).
2. Define one Postgres table per entity you are migrating.
3. Add each synced table to `database/sync-rules/sync-rules.yaml` so PowerSync
   knows what to replicate to each user.
4. Add **row-level security (RLS)** policies so users only see their own rows.
   This replaces Firebase Security Rules.

Schema, `sync-rules.yaml`, and RLS must stay aligned — see `AGENTS.md` for the
parity invariant.

## 3. Mirror the schema on the client

Add the same tables to the PowerSync client schema in `database/schema.ts` /
`database/schemas/**`. The canonical example is `features/tasks/` — copy its
shape (table definition → repository → hook → screen) for each migrated entity.

## 4. Translate the data access code

**Read — Firestore listener → `useQuery`:**

```ts
// Before (Firestore)
useEffect(() => {
  const unsub = onSnapshot(collection(db, 'tasks'), (snap) => {
    setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
  return unsub;
}, []);

// After (PowerSync local-first)
import { useQuery } from '@powersync/react';
const { data: tasks } = useQuery('SELECT * FROM tasks ORDER BY created_at DESC');
```

**Write — `setDoc` → local `execute` with a client-generated id:**

```ts
// Before (Firestore)
await setDoc(doc(collection(db, 'tasks')), { title, completed: false });

// After (PowerSync local-first)
import { randomUUID } from 'expo-crypto';
await powersync.execute(
  'INSERT INTO tasks (id, title, completed, created_at) VALUES (?, ?, ?, ?)',
  [randomUUID(), title, 0, new Date().toISOString()]
);
```

Notes:

- Always **bind values as parameters** (`?`), never string-concatenate SQL.
- Validate any dynamic column/identifier with `validateColumnName` or an
  allowlist.
- Do **not** call `supabase.from(...).insert/update/delete` for routine feature
  data — that bypasses the local-first path. Supabase is the sync boundary and
  the home for intentionally server-owned work (edge functions, etc.).

**AsyncStorage key/value → a real table:** rather than `AsyncStorage.setItem`,
model the data as a table and write through PowerSync. Keep `AsyncStorage` (or
`expo-secure-store`) only for small device-local, non-synced preferences and
secrets.

## 5. One-time data backfill

To move existing Firebase data:

1. Export your Firestore/RTDB data (Firebase console export or the Admin SDK).
2. Transform documents into relational rows matching your Postgres schema.
3. Bulk-insert into Postgres (server-side script using the service-role key —
   **never** ship that key in the app).
4. On first launch, PowerSync hydrates each user's local SQLite from Postgres
   according to the sync rules.

## 6. Verify

Run the standard gates before shipping the migration:

```bash
npm run lint
npm run typecheck
npm test
npm run i18n:check
```

Then validate offline behavior on a device/simulator: enable airplane mode, add
and edit records (the UI should respond instantly), re-enable the network, and
confirm the changes replicate to Supabase.

---

## Checklist

- [ ] Postgres tables created and migrated in `supabase/`.
- [ ] Each synced table added to `database/sync-rules/sync-rules.yaml`.
- [ ] RLS policies restrict rows per user.
- [ ] Client schema in `database/schema.ts` matches the backend.
- [ ] Reads converted to `useQuery`.
- [ ] Writes converted to `powersync.execute(...)` with client-generated IDs and
      parameter binding.
- [ ] No direct Supabase CRUD on feature data paths.
- [ ] Existing data backfilled into Postgres.
- [ ] Offline add/edit/sync verified on a device.
