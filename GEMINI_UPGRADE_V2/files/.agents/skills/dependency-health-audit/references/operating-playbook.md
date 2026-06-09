# Dependency Health Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `package.json` — primary package declarations

## Repo hotspots to inspect first

- `package.json` — dependency definitions where package versions are declared

## Triage questions

- did the patch add new copyleft dependencies?
- are dependency lockfiles clean?

## Recommended execution rhythm

1. Run the dependency health audit.
2. Review package listings for any versions resolving to `*` or `latest`.
3. Check dev vs production dependencies.

## Manual verification after fixes

- confirm `npm install` runs successfully without warnings
- run `npx expo install --check` to ensure there are no Expo native module conflicts

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/dependency-health-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#dependency-health-audit`
