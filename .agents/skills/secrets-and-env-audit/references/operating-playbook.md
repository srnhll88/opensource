# Secrets and Env Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `.env.example` — template for env variables
2. Read `config/supabase.ts` — client configuration setup

## Repo hotspots to inspect first

- `.env.example` — baseline template
- `config/supabase.ts` — supabase client key references
- `database/connector.ts` — sync remote connection rules

## Triage questions

- did the patch read a secret without `EXPO_PUBLIC_` prefix?
- does client code contain hardcoded service role API keys?
- is the private `.env` file gitignored?

## Recommended execution rhythm

1. Run the secrets and env audit.
2. Confirm no private `.env` files are in Git.
3. Review any `process.env` usages in client-side code files to check if they lack the `EXPO_PUBLIC_` prefix.

## Manual verification after fixes

- run a local search for any service role key snippets to confirm they are absent from client code
- inspect JS bundle files locally to verify no production private keys are embedded

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/secrets-and-env-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#secrets-and-env-audit`
