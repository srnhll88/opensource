# 🚩 Feature Flags & Remote Config

The starter kit contains a fully-typed, offline-first feature flags and remote configuration system. It allows developers to control application behavior dynamically, test new features safely, and customize configuration parameters reactively.

---

## ⚙️ How It Works (Resolution Order)

To ensure that feature flags are always available instantly without network roundtrips, the flags are resolved in the following strict order of precedence:

```
┌─────────────────────────────────┐
│  Local Dev Override (MMKV Store)│ ◄── Wins if set (Local Developer Mode)
└────────────────┬────────────────┘
                 │ (not overridden)
                 ▼
┌─────────────────────────────────┐
│   SQLite Database (PowerSync)   │ ◄── Wins if synced from cloud table
└────────────────┬────────────────┘
                 │ (no synced row)
                 ▼
┌─────────────────────────────────┐
│     In-Code Defaults (TS file)  │ ◄── Fallback baseline value
└─────────────────────────────────┘
```

1. **Local Dev Override**: Saved in local `react-native-mmkv` key-value storage. This allows developers to test feature variations locally via the DevTools Dashboard.
2. **SQLite Database**: Synced from the cloud Supabase `feature_flags` table via PowerSync. As soon as the database syncs a change, the UI reactively updates.
3. **In-Code Defaults**: Configured statically in [flags/defaults.ts](../flags/defaults.ts).

---

## 🚀 Usage

### 1. Defining Flags

All flags are declared in [flags/types.ts](../flags/types.ts) and assigned default values in [flags/defaults.ts](../flags/defaults.ts):

```typescript
export const DEFAULT_FLAGS: FeatureFlags = {
  enableBetaFeature: {
    defaultValue: false,
    description: 'Enables access to experimental beta features',
  },
  welcomeMessage: {
    defaultValue: 'Welcome to the local-first starter!',
    description: 'Greeting banner message',
  },
};
```

### 2. React Hook

Use the reactive hook `useFlag(key)` in your components. The hook is type-safe: requesting an undefined flag will trigger a compile-time TypeScript error.

```tsx
import { useFlag } from './flags';

export function HomeHeader() {
  const welcomeMessage = useFlag('welcomeMessage');
  const enableBeta = useFlag('enableBetaFeature');

  return (
    <View>
      <Text>{welcomeMessage}</Text>
      {enableBeta && <BetaFeatureBadge />}
    </View>
  );
}
```

---

## 🛡️ Database Schema & RLS

### PostgreSQL Schema

The remote schema is defined in Supabase migrations:

```sql
CREATE TABLE public.feature_flags (
    id TEXT PRIMARY KEY,
    value TEXT NOT NULL, -- JSON stringified representation
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

### Row Level Security (RLS)

The remote database permits **global read access** to all authenticated app clients, but restrict **write access** exclusively to administrative staff (or service role scripts):

```sql
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;

-- Allow read access to all authenticated users
CREATE POLICY "Allow read access for all authenticated users" ON public.feature_flags
    FOR SELECT TO authenticated USING (true);
```

### PowerSync Sync Rules

The sync engine distributes all rows in `feature_flags` to all clients via a global settings bucket:

```yaml
bucket_definitions:
  global_settings:
    data:
      - SELECT * FROM feature_flags
```

---

## 🛠️ DevTools Dashboard

You can toggle or cycle through overrides inside the in-app DevTools Panel (accessible from the settings screen). This allows you to simulate different configurations instantly on a physical device or simulator.
