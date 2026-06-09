# 🛡️ Security Threat Model

This document outlines the security assets, trust boundaries, potential threats, and mitigations for the **Expo Local-First Starter Kit**.

---

## 💎 Assets (What We Protect)

1. **User Personal Data**: User profiles (`user_profiles`) containing email addresses, names, and avatar photos.
2. **Device Credentials & Tokens**: OAuth access tokens, refresh tokens, and push notification device tokens (`push_tokens`).
3. **Application State & Tasks**: User tasks, attachments, and notification queue messages.
4. **Administrative Configs**: Remote feature flags and system configuration preferences.

---

## 🗺️ Trust Boundaries

```
[ Local Device ] (Trusted Client Boundary)
       │
       ├─► Secure Store (encrypted keychain for auth session)
       ├─► SQLite (plaintext or encrypted local database file)
       │
 ──────┼─────────────────────────────────────────────────── (Internet Boundary)
       │
 [ PowerSync Gateway ] (Sync Transit)
       │
 ──────┼─────────────────────────────────────────────────── (Private Network Boundary)
       │
 [ Supabase Cloud ] (Public API & Cloud Boundary)
       ├─► PostgreSQL (Storage Engine with Row Level Security)
       └─► Auth Server / Storage Buckets
```

- **Device Boundary**: Storing authentication tokens in Expo `SecureStore` (keychain) is trusted. SQLite data is stored in the app's sandboxed filesystem.
- **Transit Boundary**: Communication between the device, PowerSync gateway, and Supabase occurs exclusively over TLS-encrypted HTTPS/WebSockets.
- **Cloud Boundary**: Supabase handles user auth and database storage. Security relies on strict Row-Level Security (RLS) policies.

---

## ⚡ Threat Analysis & Mitigations

### 1. Data Leakage via Local SQLite Database

- **Threat**: An attacker with physical access to an unlocked device (or root privileges) extracts the SQLite file and reads other users' data.
- **Mitigation**: Android/iOS sandbox filesystems isolate application directories. For military-grade security, developers can compile SQLCipher with PowerSync to encrypt the SQLite file at rest.

### 2. Cross-user Data Access (RLS Bypass)

- **Threat**: A malicious user intercepts HTTP payloads or issues Supabase requests to read or write database rows belonging to another user.
- **Mitigation**: Every synced table in Supabase has **Row-Level Security (RLS)** enabled. Access policies enforce `auth.uid() = user_id` (or `id` for profiles), ensuring the server rejects any request violating user boundaries.

### 3. SQL Injection on Local Queries

- **Threat**: Inputting malicious input into query fields that execute custom SQL, corrupting the database or leaking fields.
- **Mitigation**: We utilize parameterized query helpers (e.g. in [sqlSecurity.ts](../database/utils/sqlSecurity.ts)) which bind arguments as variables instead of string concatenation.

### 4. Push Token Hijack / Spamming

- **Threat**: A user steals device push tokens from another user and triggers rogue push alerts.
- **Mitigation**: The `push_tokens` table enforces RLS ensuring only the token owner can modify or read it. Downstream notification worker routines verify user authentication before sending.
