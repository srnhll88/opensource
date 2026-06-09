# privacy-rls-storage-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [PRV-RLS-001] Supabase table is created without nearby row level security enablement.
  - Expected fix: Enable RLS and add least-privilege policies for every app table.
- [PRV-RLS-002] RLS policy contains broad true/using true condition.
  - Expected fix: Restrict policies to auth.uid(), ownership, team membership, or explicit service boundary.
- [PRV-RLS-003] Service role or privileged Supabase key appears in client-reachable code.
  - Expected fix: Move service-role operations to Supabase edge functions or CI secrets.

## Warning review

- [PRV-RLS-004] Storage bucket appears public or unrestricted.
  - Expected fix: Use private buckets plus signed URLs unless public access is intentionally documented.
- [PRV-RLS-005] Potential PII logging or analytics event detected.
  - Expected fix: Redact email/token/session/user payloads before logging or sending analytics.

