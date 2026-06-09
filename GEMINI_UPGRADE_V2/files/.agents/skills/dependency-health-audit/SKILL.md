---
name: dependency-health-audit
description: audit package dependencies for unpinned versions, outdated packages, duplicate dependencies, and license compliance in package.json. Use when adding, removing, or updating libraries.
---

# Dependency Health Audit

## Mission

Static dependency scanner checking for unpinned ranges, deprecated modules, license policy issues, and version drift in `package.json`.

## Use this skill when

- a patch changes `package.json` or `package-lock.json`
- adding new third-party node packages
- troubleshooting build-time or Expo dependency resolution issues

## Read first in this repo

1. Read `package.json` — application package declarations

## Repo hotspots to inspect first

- `package.json` — dependency registry definitions

## Investigation flow

1. Parse dependencies and devDependencies in `package.json`.
2. Scan for unpinned ranges (`*` or `latest` or missing versions).
3. Validate against a basic license policy.

## Standard command paths

### Feature-scoped run

```bash
node .agents/skills/dependency-health-audit/scripts/run_dependency_health_audit.js --output=.tmp/deps-audit/report.json
```

## Inputs this skill expects

- `package.json`

## Output contract

- JSON, Markdown, and SARIF reports with reportVersion, skillId, suiteContractVersion, and artifactPaths metadata
- Primary entrypoint: `.agents/skills/dependency-health-audit/scripts/run_dependency_health_audit.js`

## Repo-specific triage questions

- does the dependency list contain packages set to `*` or `latest`?
- did the patch add duplicate dependencies in both dev and production pools?

## Manual verification after fixes

- run `npm install` and verify the package lock resolves correctly
- run `npx expo install --check` to verify Expo-compatible native module versions

## Boundaries and false-positive guards

- ignore minor version increments if they match standard semantic versioning bounds (`^` or `~`)
- devDependencies license restrictions are generally ignored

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
