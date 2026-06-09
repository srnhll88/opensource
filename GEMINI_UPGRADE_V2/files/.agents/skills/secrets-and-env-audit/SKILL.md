---
name: secrets-and-env-audit
description: audit codebase for exposed environment variables, client-side secret leaks, service role keys, and committed secret configuration files. Use when reviewing code that accesses external APIs, database keys, or environment settings.
---

# Secrets and Env Audit

## Mission

Static codebase scanner for environment variable leaks, client-side secret exposure, and committed configuration secrets.

## Use this skill when

- a patch adds or modifies environment variable usage (`process.env`)
- API keys, credentials, or remote endpoints are updated
- configuring client-side integration helpers (such as Supabase credentials)

## Read first in this repo

1. Read `.env.example` — environment variables baseline example
2. Read `config/supabase.ts` — Supabase integration client credentials

## Repo hotspots to inspect first

- `.env` — local environment file (must not be committed)
- `config/supabase.ts` — client-side initialization credentials
- `database/connector.ts` — replication and remote API synchronization

## Investigation flow

1. Scan files for client-side API secret calls or references to non-EXPO_PUBLIC environment variables.
2. Check for hardcoded API keys, private keys, or credentials.
3. Check for committed `.env` files.

## Standard command paths

### Feature-scoped run

```bash
node .agents/skills/secrets-and-env-audit/scripts/run_secrets_env_audit.js --feature=tasks --output=.tmp/secrets-audit/report.json
```

### Patch-scoped run

```bash
node .agents/skills/secrets-and-env-audit/scripts/run_secrets_env_audit.js --changed-files-file=.tmp/changed-files.txt --output=.tmp/secrets-audit/report-patch.json
```

## Inputs this skill expects

- codebase files (JS, TS, TSX, JSX)
- `.env` and other environment files

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- Primary entrypoint: `.agents/skills/secrets-and-env-audit/scripts/run_secrets_env_audit.js`

## Repo-specific triage questions

- did the patch access a backend secret using `process.env` on client-side code?
- does the client code contain any hardcoded service role API keys?
- is the local `.env` file listed in `.gitignore` and not committed to git?

## Manual verification after fixes

- confirm the Supabase Client uses the public anonymous key (`EXPO_PUBLIC_SUPABASE_ANON_KEY`) instead of the service role key
- check the compiled JS bundle for any leaked sensitive key strings

## Boundaries and false-positive guards

- public keys (such as `EXPO_PUBLIC_` prefixed keys) are allowed to be in client code
- ignore mock credentials or local dev keys if explicitly documented inside tests or mocks

## Follow-up skill chain

- `expo-config-audit`
- `audit-triage-orchestrator`
- `feature-ship-readiness`

Use `references/skill-contract.json` for machine-readable metadata and `references/operating-playbook.md` for human operating guidelines.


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

## References

- `references/checklist.md`
- `references/rules.md`
- `references/rule-catalog.json`
- `references/skill-contract.json`
- `references/operating-playbook.md`
- `../COMMAND_CATALOG.json`
- `../SKILL_CONTRACT_INDEX.json`
- `../REPO_HOTSPOTS_BY_SKILL.md`
