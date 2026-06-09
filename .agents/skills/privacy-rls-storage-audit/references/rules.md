# privacy-rls-storage-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: privacy-rls-storage-audit
- Rule count: 5

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| PRV-RLS-001 | error | rls | no | Supabase table is created without nearby row level security enablement. |
| PRV-RLS-002 | error | rls | no | RLS policy contains broad true/using true condition. |
| PRV-RLS-003 | error | secrets | no | Service role or privileged Supabase key appears in client-reachable code. |
| PRV-RLS-004 | warn | storage | no | Storage bucket appears public or unrestricted. |
| PRV-RLS-005 | warn | pii | no | Potential PII logging or analytics event detected. |

## Rule details

### PRV-RLS-001

- Severity: error
- Category: rls
- Supports fix plan: no
- Source: .agents/skills/privacy-rls-storage-audit/scripts/run_privacy_rls_storage_audit.js:22
- Summary: Supabase table is created without nearby row level security enablement.
- Remediation: Enable RLS and add least-privilege policies for every app table.

### PRV-RLS-002

- Severity: error
- Category: rls
- Supports fix plan: no
- Source: .agents/skills/privacy-rls-storage-audit/scripts/run_privacy_rls_storage_audit.js:23
- Summary: RLS policy contains broad true/using true condition.
- Remediation: Restrict policies to auth.uid(), ownership, team membership, or explicit service boundary.

### PRV-RLS-003

- Severity: error
- Category: secrets
- Supports fix plan: no
- Source: .agents/skills/privacy-rls-storage-audit/scripts/run_privacy_rls_storage_audit.js:24
- Summary: Service role or privileged Supabase key appears in client-reachable code.
- Remediation: Move service-role operations to Supabase edge functions or CI secrets.

### PRV-RLS-004

- Severity: warn
- Category: storage
- Supports fix plan: no
- Source: .agents/skills/privacy-rls-storage-audit/scripts/run_privacy_rls_storage_audit.js:25
- Summary: Storage bucket appears public or unrestricted.
- Remediation: Use private buckets plus signed URLs unless public access is intentionally documented.

### PRV-RLS-005

- Severity: warn
- Category: pii
- Supports fix plan: no
- Source: .agents/skills/privacy-rls-storage-audit/scripts/run_privacy_rls_storage_audit.js:26
- Summary: Potential PII logging or analytics event detected.
- Remediation: Redact email/token/session/user payloads before logging or sending analytics.

