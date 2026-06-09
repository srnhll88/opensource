# Bundle & Asset Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `metro.config.js` — configures Extensions
2. Read `perf-budgets.json` — defines size budgets

## Repo hotspots to inspect first

- `assets/` — directory containing icons, splash screens, and images
- `metro.config.js` — defines source and asset extension filters
- `perf-budgets.json` — keeps maximum file size budget limits

## Triage questions

- did the patch add new image assets without optimization or compression?
- is the basic `Image` component from `react-native` imported directly?
- is there a budget threshold config in `perf-budgets.json`?

## Recommended execution rhythm

1. Scan files with `run_bundle_asset_audit.js` to detect heavy files or basic Image components.
2. Optimize media using compression utilities or replace react-native Image imports with `expo-image` or `CachedImage`.

## Manual verification after fixes

- confirm the images render correctly on standard screens.
- check production export sizes via `npx expo export`.

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/bundle-and-asset-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#bundle-and-asset-audit`
