# Secrets and Env Audit

This skill provides automated static scanning of code files and configuration to prevent secret keys and private environment variables from leaking into the compiled client-side application bundle.

## Key Checks

- **Client-Side Secret Leak (`SEC-ENV-001`)**: Detects service role key or administrative secrets in client-side directories.
- **Direct Environment Access (`SEC-ENV-002`)**: Warns when accessing environment variables without `EXPO_PUBLIC_` prefix (e.g. `process.env.DB_PASSWORD`), which Expo will not inline, causing runtime undefined crashes or accidental leakage.
- **Hardcoded Secret Keys (`SEC-ENV-003`)**: Flags potential hardcoded API keys, private keys, or passwords.
- **Committed Environment Files (`SEC-ENV-004`)**: Warns if private `.env` files are tracked by Git.

## Usage

Run the scanner locally:

```bash
node .agents/skills/secrets-and-env-audit/scripts/run_secrets_env_audit.js --feature=tasks --output=.tmp/secrets-audit/report.json
```

## Companions

- `references/skill-contract.json`
- `references/operating-playbook.md`

## CLI Options and Suppressions

This skill supports the following CLI options:
- `--root`: Specify the root folder of the project to audit.
- `--changed-files`: CSV list of changed files for patch-scoped audits.
- `--changed-files-file`: Path to a file containing a list of changed files.
- `--suppressions`: Path to a JSON file containing governed suppressions ledger.
- `--strict-suppressions`: Set to true to enforce strict suppressions matching.

Companions:
- Machine-readable contract: [skill-contract.json](references/skill-contract.json)
- Human operating playbook: [operating-playbook.md](references/operating-playbook.md)
