# Database Synchronization & Conflict Resolution

This document details how the synchronization pipeline and offline write-conflict resolution strategies work between the local SQLite database (via PowerSync) and the cloud database (via Supabase).

---

## 🔄 Synchronization Lifecycle

When the application makes a local change (e.g. creating, updating, or deleting a task), it is written immediately to the local SQLite database. PowerSync queues this mutation into the local CRUD transaction queue. When an active connection to the backend is present, these queued transactions are sent sequentially to the `SupabaseConnector`.

### Flow Diagram

```mermaid
graph TD
    A[Local User Write] --> B[Write to SQLite]
    B --> C[Queue in Local CRUD Queue]
    C --> D{Connected to Backend?}
    D -- No --> E[Remain in SQLite / Offline Mode]
    D -- Yes --> F[Process in SupabaseConnector]
    F --> G[Sort Mutations by Dependency Order]
    G --> H[Check for Server Conflict]
    H -- Conflict Detected --> I[Apply Pluggable Conflict Strategy]
    H -- No Conflict --> J[Apply Mutation to Supabase]
    I -- Strategy: Skip --> K[Ignore Local / Retain Server Data]
    I -- Strategy: Upsert --> L[Upsert Merged Data to Supabase]
    I -- Strategy: Throw --> M[Throw ConflictError]
    J --> N[Complete Transaction in SQLite]
    K --> N
    L --> N
```

---

## 🛠️ Table Dependency Ordering

To avoid foreign key violations, mutations in a transaction are sorted using the `TABLE_DEPENDENCY_ORDER` map prior to upload:

1. **`user_profiles`** (Processed first; dependencies)
2. **`push_tokens`**
3. **`notification_queue`**
4. **`user_notification_preferences`**
5. **`tasks`**

---

## ⚡ Pluggable Write-Conflict Resolution

When a record modified by the client already exists on the server, the `SupabaseConnector` retrieves the server's record and routes it through a pluggable conflict strategy based on the table name.

### Available Strategies

Located at [strategies.ts](../database/conflict/strategies.ts):

| Strategy                  | Description                                                                                   | Typical Use Case                       |
| :------------------------ | :-------------------------------------------------------------------------------------------- | :------------------------------------- |
| **Last-Write-Wins (LWW)** | Compares `updated_at` (or `created_at`). The newer timestamp wins. If equal, the client wins. | `tasks`, `user_profiles`               |
| **Client Wins**           | The local client changes always overwrite the server's state.                                 | `push_tokens` (volatile device tokens) |
| **Server Wins**           | Discards client modifications. The server's state is preserved.                               | `notification_queue` (system-owned)    |
| **Field-Level-Merge**     | Merges individual properties of the local and server records. Local changes take precedence.  | `user_notification_preferences`        |

---

## 🔁 Retry & Backoff Configuration

Transient network or server errors are retried automatically with exponential backoff and randomized jitter to prevent thundering herd problems:

- **Max Retries**: 3
- **Initial Delay**: 1,000ms
- **Max Delay**: 10,000ms
- **Backoff Multiplier**: 2
- **Jitter Factor**: ±10%

Permanent failures (e.g. schema violations or missing tables) bypass retries and complete the transaction immediately to prevent sync queue blockage.
