# Expo Config Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `app.json` — primary Expo configuration
2. Read `eas.json` — EAS build profiles

## Repo hotspots to inspect first

- `app.json` — primary application config where permission descriptors are declared
- `eas.json` — EAS configuration mapping for updates and build variants
- `metro.config.js` — Metro configuration affecting bundling and asset compilation

## Triage questions

- did the patch add permission usage without declaring iOS description keys?
- are URL schemes matching deep link redirect mappings?
- is the app configured for the New Architecture?

## Recommended execution rhythm

1. Run the config audit to inspect `app.json` and `eas.json`.
2. Inspect any warnings or errors regarding missing permissions or mismatched schemas.
3. Fix issues directly in `app.json` or `eas.json`.

## Manual verification after fixes

- confirm `npx expo prebuild --clean` successfully generates native folder structures without build or configuration errors
- check that native iOS permissions show the expected prompt description when requested in a test simulator
- confirm the deep links are routed properly

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/expo-config-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#expo-config-audit`
