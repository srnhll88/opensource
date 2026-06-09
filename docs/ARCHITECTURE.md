# Architecture

> A deep-dive reference for contributors and integrators building on or extending this template. Read this before touching core infrastructure.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Provider Stack](#2-provider-stack)
3. [Data Flow](#3-data-flow)
4. [Offline-First Sync Lifecycle](#4-offline-first-sync-lifecycle)
5. [Recommended Modular Extension Pattern](#5-recommended-modular-extension-pattern)
6. [Navigation Architecture](#6-navigation-architecture)
7. [Module Dependency Table](#7-module-dependency-table)
8. [Key Design Patterns](#8-key-design-patterns)
9. [Unified Structured Logging](#9-unified-structured-logging)

---

## 1. System Overview

This template is a **production-grade, offline-first mobile application skeleton** built with React Native/Expo. Its design philosophy is _local-first_: all user interactions write to a local SQLite database via PowerSync first, and changes propagate to the Supabase cloud backend asynchronously. This ensures sub-10 ms write latency regardless of network conditions.

The system is organized into six primary module areas:

| Module            | Path                | Responsibility                                                               |
| ----------------- | ------------------- | ---------------------------------------------------------------------------- |
| **Auth**          | `auth/`             | Supabase authentication, session management, auth guards, profile management |
| **Database**      | `database/`         | PowerSync setup, schema registry, migrations, sync rules                     |
| **Design System** | `design-system-v2/` | Premium UI components, design tokens, theme engine                           |
| **Notifications** | `notifications/`    | Enterprise v4.0 — 16 services, core templates, push, rate-limiting           |
| **Localization**  | `localization/`     | i18next configuration, optimized translation namespaces                      |
| **Supabase**      | `supabase/`         | Database migrations, baseline RLS policies                                   |

---

## 2. Provider Stack

The application wraps all screens in a deterministic provider hierarchy defined in `App.js`. Each provider is isolated and loaded with a try/catch guard so a failure in a non-critical provider does not bring down the whole app.

```mermaid
graph TD
    A["GestureHandlerRootView\n(react-native-gesture-handler)"]
    B["SafeAreaProvider\n(react-native-safe-area-context)"]
    C["SupabaseAuthProvider\n(auth/SupabaseAuthContext)"]
    D["PowerSyncProvider\n(database/PowerSyncProvider)"]
    E["ThemeProvider\n(design-system-v2/theme)"]
    F["ScreenProvider\n(design-system-v2/components/screen)"]
    G["NotificationProvider\n(notifications/context)"]
    H["ToastProvider\n(notifications/components)"]
    I["CelebrationProvider\n(design-system-v2/components)"]
    J["NavigationContainer\n(@react-navigation/native)"]
    K["RootNavigator\n(Auth → Main)"]

    A --> B --> C --> D --> E --> F --> G --> H --> I --> J --> K
```

### Provider Responsibilities

| Provider                 | Layer    | Key Exports                                             |
| ------------------------ | -------- | ------------------------------------------------------- |
| `GestureHandlerRootView` | Native   | Pan, swipe, pinch gesture recognition                   |
| `SafeAreaProvider`       | Layout   | Safe area insets for notches, home bars                 |
| `SupabaseAuthProvider`   | Auth     | `useSupabaseAuth()` — user session, signIn, signOut     |
| `PowerSyncProvider`      | Data     | `useQuery()`, `usePowerSync()` — reactive local DB      |
| `ThemeProvider`          | UI       | `useTheme()` — resolved design tokens, color mode       |
| `ScreenProvider`         | UI       | `useScreen()` — screen-level config (header, safe area) |
| `NotificationProvider`   | Infra    | `useNotifications()` — schedule, cancel, preferences    |
| `ToastProvider`          | Feedback | `useToast()` — imperative toast API                     |
| `CelebrationProvider`    | Feedback | `useCelebration()` — confetti, streak animations        |

---

## 3. Data Flow

Every user action flows through a predictable pipeline that guarantees offline durability before attempting any network call.

```mermaid
flowchart LR
    UA["User Action\n(tap, form submit)"]
    LS["Local SQLite\n(PowerSync-managed)"]
    SE["PowerSync\nSync Engine"]
    SB["Supabase\nPostgres + RLS"]
    EF["Edge Functions\n(Deno / Supabase)"]
    PN["Push Notifications\n(APNs / FCM)"]
    OD["Other Devices\n(same user)"]

    UA -->|"write (< 10 ms)"| LS
    LS -->|"UI reads (reactive)"| UA
    LS <-->|"WebSocket sync\n(authenticated JWT)"| SE
    SE <-->|"CRUD + RLS check"| SB
    SB -->|"database trigger / pg_net"| EF
    EF -->|"Expo Push / FCM / APNs"| PN
    SB <-->|"sync"| OD
```

### Write Path (Happy Path)

1. Component calls a repository function (e.g., `userProfileRepository.update(data)`).
2. Repository executes `powersync.execute(UPDATE ...)` against the local SQLite database.
3. PowerSync queues the mutation in its upload queue.
4. The UI immediately re-renders via `useQuery()` reactive subscription (optimistic).
5. PowerSync's sync engine uploads the queued mutation to Supabase via the authenticated connector.
6. Supabase applies the mutation, RLS validates the write, and the row is persisted.
7. Any related Postgres triggers fire (e.g., push notification queue rules, stats updates).

### Read Path

1. Component uses `useQuery(sql, params)` from `@powersync/react`.
2. PowerSync compiles the query against local SQLite and returns a reactive result set.
3. Whenever the underlying tables change (local write or sync download), the query automatically re-runs and the component re-renders.

### Offline Behavior

- Writes are always accepted locally first — the user sees instant feedback.
- Mutations are durably queued in PowerSync's upload queue (SQLite-backed).
- On reconnect, the sync engine processes the upload queue with exponential backoff.
- Conflict resolution defaults to **last-write-wins** per row; custom resolution can be injected in `database/connector.ts`.

---

## 4. Offline-First Sync Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Initializing: App boot
    Initializing --> Connecting: PowerSync.connect()
    Connecting --> Syncing: WebSocket established
    Syncing --> Connected: Initial sync complete
    Connected --> Syncing: Incremental sync (checkpoint)
    Connected --> Disconnected: Network lost
    Disconnected --> LocalOnly: Writes queued locally
    LocalOnly --> Reconnecting: Network restored
    Reconnecting --> Syncing: Re-authenticate + resume
    Syncing --> Connected: Catch-up sync complete
```

### Sync Phases

| Phase            | Description                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| **Initializing** | PowerSync SQLite database is opened; schema is applied.                                          |
| **Connecting**   | Connector authenticates with Supabase, obtains a sync token.                                     |
| **Syncing**      | PowerSync downloads checkpoints from the sync service. Tables are populated in dependency order. |
| **Connected**    | Bidirectional sync is active. Writes upload; server changes download as diffs.                   |
| **LocalOnly**    | Network unavailable. All reads/writes operate purely on local SQLite. Upload queue accumulates.  |
| **Reconnecting** | Connectivity restored. Re-auth attempted with token refresh.                                     |

### Sync Rules

Sync rules are defined in `database/sync-rules/sync-rules.yaml`. They control **which rows** each authenticated user receives. Key strategies:

- **User-scoped buckets**: `WHERE user_id = token_parameters.user_id` — each user only downloads their own rows (e.g., user profiles and notifications).
- **Global buckets**: Reference/lookup tables synced to all users.

---

## 5. Recommended Modular Extension Pattern

When adding a new feature or module to the template, it is recommended to register its navigation routes, database schema, and translation namespaces independently to keep the core shell clean and modular.

### Registry Entry Shape

```typescript
// Example: features/tasks/index.ts
import { FeatureRegistration } from '../shared/types/feature';
import { TasksNavigator } from './navigation/TasksNavigator';
import { tasksSchema } from '../../database/schemas/tasks.schema';

export const TasksFeature: FeatureRegistration = {
  /** Unique identifier used in navigation, analytics, and feature flags */
  id: 'tasks',

  /** Display name (i18n key) */
  labelKey: 'common:features.tasks',

  /** Ionicons icon name for tab bar */
  icon: 'checkbox-outline',

  /** Stack navigator exported from the feature */
  navigator: TasksNavigator,

  /** PowerSync schema tables owned by this feature */
  schema: tasksSchema,

  /** Whether this feature requires an active network connection to function */
  requiresSync: true,
};
```

---

## 6. Navigation Architecture

Navigation follows a three-tier hierarchy: **Tab → Stack → Modal**. This mirrors the mental model users have of the app structure (where am I? → what sub-pages exist? → temporary overlays).

```mermaid
graph TD
    Root["RootNavigator\n(Native Stack)"]
    Auth["AuthNavigator\n(Login / Signup)"]
    Main["MainNavigator\n(Bottom Tabs)"]

    Root --> Auth
    Root --> Main

    Main --> T1["Tab: Today\n(HomeScreen)"]
    Main --> T2["Tab: Me\n(MoreScreen)"]

    T1 --> S1["TodayDetailScreen"]
    T2 --> S2["EditProfileScreen"]
    T2 --> S3["ChangePasswordScreen"]

    S2 --> M1["Modal: ColorPalettePicker\n(Bottom Sheet)"]
```

### Screen Header Pattern

All screens use the `SafeView` component from `design-system-v2` which integrates with `ScreenProvider` to declare header configuration declaratively:

```typescript
import { SafeView } from '../../design-system-v2/components/SafeView';

export function EditProfileScreen() {
  return (
    <SafeView
      header={{
        title: 'Edit Profile',
        showBackButton: true,
      }}
    >
      {/* screen content */}
    </SafeView>
  );
}
```

---

## 7. Module Dependency Table

Dependencies flow **downward only**. Feature modules must never import from each other directly — they communicate via shared services or navigation parameters.

| Module                        | Depends On                  | Consumed By                        |
| ----------------------------- | --------------------------- | ---------------------------------- |
| `design-system-v2/tokens`     | (none — pure constants)     | All modules                        |
| `design-system-v2/components` | `tokens`, `hooks`           | `auth`, features                   |
| `design-system-v2/hooks`      | `tokens`                    | `components`, features             |
| `design-system-v2/theme`      | `tokens`, `components`      | `App.js`, all screens              |
| `localization`                | (i18next, react-i18next)    | All modules                        |
| `database/schemas`            | (PowerSync types)           | `database/schema`, custom features |
| `database/schema`             | `schemas/*`                 | `database/powersync`, connector    |
| `database/connector`          | `database/schema`, Supabase | `database/PowerSyncProvider`       |
| `database/PowerSyncProvider`  | `connector`, `powersync`    | `App.js`                           |
| `auth/SupabaseAuthContext`    | Supabase client             | `App.js`, custom features          |
| `notifications/templates`     | `localization`              | `notifications/services`           |
| `notifications/services`      | `templates`, PowerSync      | `notifications/context`            |
| `notifications/context`       | `services`                  | `App.js`, custom features          |

---

## 8. Key Design Patterns

### 1. Repository Pattern for Data Access

Every feature accesses its data through a repository layer that abstracts PowerSync queries. This makes data access testable and keeps SQL out of UI components.

```typescript
// database/repositories/userProfileRepository.ts
export const userProfileRepository = {
  get: (userId: string) =>
    powersync.get<UserProfile>(
      `
      SELECT * FROM user_profiles
      WHERE id = ?
    `,
      [userId]
    ),

  updateDisplayName: async (userId: string, name: string) =>
    powersync.execute(`UPDATE user_profiles SET display_name = ? WHERE id = ?`, [name, userId]),
};
```

### 2. Reactive Queries via `useQuery`

Components subscribe to data with `useQuery`, which automatically re-renders when the underlying SQLite table changes (local or synced write).

```typescript
const { data: profile, isLoading } = useQuery<UserProfile>(
  'SELECT * FROM user_profiles WHERE id = ? LIMIT 1',
  [user.id]
);
```

### 3. Design Token Consumption

Components never hard-code colors, sizes, or spacing. All visual values come from the theme system:

```typescript
const { theme } = useTheme();
const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface.primary,
    borderRadius: theme.radii.lg,
    padding: theme.space[4],
    shadowColor: theme.shadows.md.color,
  },
});
```

### 4. Namespace-Scoped Translation

All strings are looked up via the i18next `useTranslation` hook with explicit namespace scoping:

```typescript
const { t } = useTranslation({ ns: 'common' });
return <Text>{t('buttons.save')}</Text>;
```

### 5. Notification Template Composition

Push notifications are sent by instantiating pre-built templates rather than constructing payloads ad hoc:

```typescript
import { QuickNotifications } from '../../notifications/templates/NotificationTemplates';

await notificationService.schedule(QuickNotifications.reminder('Check your daily tasks summary!'));
```

### 6. Schema-First Database Design

All tables are defined in TypeScript schema files (`database/schemas/*.schema.ts`) that generate the PowerSync SQLite schema. The Supabase migration SQL is kept in sync.

### 7. Dependency-Ordered Table Creation

The baseline migration (`00000000000000_baseline.sql`) follows a strict dependency order:

- **Level 1** — Auth and profile tables (no foreign key dependencies)
- **Level 2** — System and preference configurations (depends on Level 1)
- **Level 3** — Log and event queues (depends on Level 1 & 2)

This ordering ensures table structures never reference foreign keys of tables that do not yet exist.

### 8. Row-Level Security Everywhere

Every table in the Supabase schema has a Row-Level Security policy enforcing `user_id = auth.uid()` or owner-only access. No application-layer authorization check replaces database-level RLS.

### 9. Offline-Safe UUIDs

All primary keys are client-generated UUIDs (v4). This allows the client to create rows locally and reference them in related tables before the server has seen the write — essential for offline-first operation.

---

_For database schema details, see [`docs/DATABASE.md`](./DATABASE.md)._
_For design system architecture, see [`docs/DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md)._
_For notification system internals, see [`docs/NOTIFICATIONS.md`](./NOTIFICATIONS.md)._

---

## 9. Unified Structured Logging

The application routes all logs through a centralized, namespaced, level-aware logging system (`shared/logger.ts`). This ensures raw console logs are kept out of production bundles, and provides a centralized chokepoint for secret/PII redaction and observability transport hooks.

### Key Features

- **Log Gating:** Minimizes production noise by filtering logs by level (`debug` | `info` | `warn` | `error`). The default is `debug` in development and `warn` in production.
- **PII and Secret Redaction:** Automatically filters out sensitive keys matching `/(token|key|secret|password|authorization|email)/i` in log contexts, substituting `[REDACTED]`.
- **Namespaced Child Loggers:** Create context-aware loggers per module (e.g. `logger.child('Auth')`) to make log messages easy to trace.
- **Pluggable Transports:** Easily hook up third-party telemetry services (like Sentry in Task 03) to automatically capture and upload error/warn logs.

### Usage Example

```typescript
import { logger } from '@/shared/logger';

const log = logger.child('TaskService');

// Simple message
log.info('Task created successfully');

// Logging with context (secrets will be automatically redacted)
log.warn('Authentication attempt failed', {
  username: 'alice',
  password: 'supersecretpassword123', // Will be logged as [REDACTED]
});
```

<!-- V4_SCHEMA_DOC_VERIFICATION -->

## Schema documentation verification

When database schema, migrations, or PowerSync sync rules change, regenerate and verify documentation before merging:

```bash
npm run db:generate-docs
npm run verify:docs
```
