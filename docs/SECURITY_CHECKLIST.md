# 📋 Production Security Checklist

Adopting this template for production? Follow this checklist to ensure your deployment is completely secure.

---

## 🔒 1. Supabase / Postgres Configuration

- [ ] **Enable RLS on All Tables**: Verify that Row Level Security is enabled on every table in the `public` schema. Run:
  ```sql
  SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';
  ```
  Ensure all return `true`.
- [ ] **Restrict API Keys**: Do not use the `service_role` key anywhere in the mobile client code or expose it in bundle environment variables. Only use the `anon` key.
- [ ] **Secure Storage Buckets**: Verify RLS policies on the `task-attachments` bucket. Restrict write/delete access to authenticated owners.
- [ ] **Revoke Default Schema Access**: Ensure public users cannot execute administrative functions or invoke unchecked procedures.

---

## 📱 2. Mobile App Config

- [ ] **Rotate Secret/JWT Keys**: Replace default placeholder passwords, signing keys, and secrets in your production Supabase project settings.
- [ ] **Expo SecureStore**: Verify that authentication session tokens are stored exclusively in Expo `SecureStore`, not in plaintext `AsyncStorage`.
- [ ] **Prohibit EXPO*PUBLIC*\* Leakage**: Review your `.env` and `app.json`. Never prefix private dashboard credentials or database passwords with `EXPO_PUBLIC_`, otherwise they will compile into the JS app bundle.
- [ ] **Sentry DSN Scoping**: Ensure Sentry DSNs are locked to your project and do not contain sensitive access tokens in their URLs.

---

## 🛡️ 3. Infrastructure & CI/CD

- [ ] **Enable Dependabot**: Maintain weekly automated security updates for third-party dependencies.
- [ ] **CI Secret Protection**: Ensure Gitleaks or similar secret detection is executed before merging branches to main.
- [ ] **HTTPS Enforcements**: Enforce SSL connections for all custom backend domains.
