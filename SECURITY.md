# Security Policy

We take security seriously. This document explains the security features of the template, best practices for preventing leaks, and the vulnerability disclosure process.

---

## 1. Supported Versions

We support security patches for the following versions:

| Version | Supported | Notes                  |
| ------- | --------- | ---------------------- |
| 1.0.x   | Yes       | Current public release |
| < 1.0.0 | No        | Beta pre-releases      |

---

## 2. Reporting a Vulnerability

If you discover a security vulnerability in this template:

1. **Do not create a public issue**.
2. Email your findings confidentially to: **srnhll88@gmail.com**.
3. We operate under a **90-day responsible disclosure window**. We will acknowledge receipt of your report within **24 hours**, provide updates every **7 days**, and release a patch publicly once resolved.

For encrypting your report, please fetch our PGP public key from `/docs/assets/security.asc`.

---

## 3. Core Security Features

This template is built with standard security practices out-of-the-box:

- **Row Level Security (RLS)**: Enforced on all Supabase tables so users can only access their own data.
- **Secure Key Storage**: Utilizes `expo-secure-store` to persist authentication tokens and credentials on devices using hardware keystores (Keychain on iOS, Keystore on Android).
- **Input Validation**: Form fields use schema-based validation to defend against injection attacks at the boundary.

---

## 4. What NOT to Do (Security Rules)

When customizing this template, make sure to:

- **Never commit `.env` files**: All private credentials must remain local or hosted as EAS secrets.
- **Never hardcode service role keys**: Keep `SUPABASE_SERVICE_ROLE_KEY` restricted to server-side environments (such as Edge Functions or secure backend endpoints). Never load it in client-side code.
- **Enforce SSL/TLS**: Always use `https://` schemas for EXPO_PUBLIC environment endpoints in production.
