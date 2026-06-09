# GitHub Copilot Instructions

Follow root `AGENTS.md` and `CLAUDE.md`. Summary:

1. This is a React Native / Expo SDK 52 TypeScript app with PowerSync local SQLite syncing to Supabase/Postgres.
2. Feature CRUD must be local-first. Do not add direct Supabase CRUD in app feature code.
3. Use strict TypeScript and avoid `any` unless a boundary requires it and the reason is documented.
4. Use `design-system-v2` components, Screen system, and theme tokens. Avoid raw colors, spacing, radii, and font sizes in app components.
5. Use `useTranslation()` for all user-facing copy. Keep `localization/translations/{en,tr,es,ar,fr,de}` in parity; check RTL for `ar`.
6. Keep schema, migrations, and `database/sync-rules/sync-rules.yaml` aligned.
7. Never commit secrets or service-role keys. Avoid logging PII/tokens/session data.
8. Prefer existing patterns in `features/tasks`, `auth`, `notifications`, `database`, and `design-system-v2`.
9. Do not hand-edit `.claude/skills/**`; regenerate from `.agents/skills/**`.
