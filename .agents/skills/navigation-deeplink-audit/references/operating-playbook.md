# Navigation & Deep Link Audit Operating Playbook

This playbook is the repo-aware companion to `README.md`, `SKILL.md`, and `skill-contract.json`.

## Read first in this repo

1. Read `auth/navigation/RootNavigator.tsx` — primary navigator
2. Read `notifications/services/DeepLinkService.ts` — deep linking service configuration

## Repo hotspots to inspect first

- `auth/navigation/RootNavigator.tsx` — layout mapping based on authentication context
- `auth/navigation/MainNavigator.tsx` — list of screen definitions when authenticated
- `notifications/services/DeepLinkService.ts` — contains supported schemes and routing segments

## Triage questions

- did the patch register a new screen in both authenticated and unauthenticated stacks?
- are custom features registered inside `DeepLinkService` matching parameters in `MainNavigator`?
- does the router have a default fallback/NotFound error path?

## Recommended execution rhythm

1. Scan files using `run_navigation_deeplink_audit.js` to identify routing issues or duplicate names.
2. Verify that any sensitive paths are fully contained under the `MainNavigator` path or require authenticated token.
3. Fix mapping gaps directly in `DeepLinkService.ts`.

## Manual verification after fixes

- confirm the deep links are routed properly in development simulator/sandbox.
- run unit tests on navigators to ensure they render fallback layouts correctly on error states.

## Machine-readable companion

- `skill-contract.json` path: `.agents/skills/navigation-deeplink-audit/references/skill-contract.json`
- `COMMAND_CATALOG.json` entry: `.agents/skills/COMMAND_CATALOG.json#navigation-deeplink-audit`
