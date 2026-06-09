# secrets-and-env-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: secrets-and-env-audit
- Rule count: 4

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| SEC-ENV-001 | error | secrets | no | Service role key or administrative secret references detected on client side. |
| SEC-ENV-002 | warn | secrets | no | Direct environment access using process.env without EXPO_PUBLIC_ prefix. |
| SEC-ENV-003 | error | secrets | no | Hardcoded API key or private credentials pattern detected. |
| SEC-ENV-004 | error | secrets | no | Committed private environment file detected. |

## Rule details

### SEC-ENV-001

- Severity: error
- Category: secrets
- Supports fix plan: no
- Source: .agents/skills/secrets-and-env-audit/scripts/run_secrets_env_audit.js:21
- Summary: Service role key or administrative secret references detected on client side.
- Remediation: Remove administrative service role keys from client-side code; use the anonymous key instead.

### SEC-ENV-002

- Severity: warn
- Category: secrets
- Supports fix plan: no
- Source: .agents/skills/secrets-and-env-audit/scripts/run_secrets_env_audit.js:29
- Summary: Direct environment access using process.env without EXPO_PUBLIC_ prefix.
- Remediation: Use EXPO_PUBLIC_ prefix for environment variables accessed in React Native client-side code.

### SEC-ENV-003

- Severity: error
- Category: secrets
- Supports fix plan: no
- Source: .agents/skills/secrets-and-env-audit/scripts/run_secrets_env_audit.js:37
- Summary: Hardcoded API key or private credentials pattern detected.
- Remediation: Move hardcoded credentials to environment variables and inject them securely.

### SEC-ENV-004

- Severity: error
- Category: secrets
- Supports fix plan: no
- Source: .agents/skills/secrets-and-env-audit/scripts/run_secrets_env_audit.js:45
- Summary: Committed private environment file detected.
- Remediation: Ensure .env and other private files are added to .gitignore and removed from Git tracking.

