# Repo Testing System Reference

Use this file when scanning this repo or creating a test discovery system.

## Current Project Facts

- App id: `com.hsrn.MyFirstProject`.
- Main docs:
  - `docs/maestro-testing-guide.md`
  - `docs/maestro-test-discovery-system-guide.md`
- Existing Maestro root: `.maestro`.
- Generated reports should go under `.tmp/test-discovery`.
- Draft flows should go under `.maestro/drafts/generated`.
- Promoted flows should go under `.maestro/tests`.

## Existing Roots

Feature roots:

```text
features/<feature>
```

Important shared roots:

```text
auth
notifications
shared/screens
design-system-v2/components/screen
design-system-v2
games/shared
games/components
```

Game roots:

```text
games/<game>
```

Do not treat `games/hooks`, `games/types`, `games/utils`, `games/data`, or `games/services` as standalone product screens. Use them as supporting evidence for game screens.

## Existing Scripts

These scripts may be used as evidence if they work, but do not trust them blindly:

```text
scripts/generate-screen-inventory.js
scripts/audit-screen-access.js
scripts/maestro-scope-audit.js
scripts/maestro-scenario-build.js
scripts/maestro-draft-generate.js
scripts/maestro-screen-build.js
scripts/testing-quality-audit.js
scripts/ui-audit-orchestrator.js
scripts/accessibility-audit.js
scripts/performance-audit.js
```

When building a new discovery script, prefer:

```text
scripts/test-surface-discovery.js
```

Suggested package scripts:

```json
{
  "test:discover": "node scripts/test-surface-discovery.js",
  "test:discover:target": "node scripts/test-surface-discovery.js --target",
  "test:coverage-map": "node scripts/test-surface-discovery.js --format=md"
}
```

## Discovery Outputs

Write:

```text
.tmp/test-discovery/manifest.json
.tmp/test-discovery/coverage-map.md
.tmp/test-discovery/missing-selectors.md
.tmp/test-discovery/blocked-surfaces.md
.tmp/test-discovery/seed-data-plan.md
.tmp/test-discovery/maestro-promotion-plan.md
.tmp/test-discovery/screens/<target>.json
.tmp/test-discovery/scenarios/<target>.json
```

## Coverage States

Use these states:

- `covered`
- `drafted`
- `partial`
- `audit_only`
- `missing`
- `blocked`
- `not_applicable`

Never count `.maestro/drafts` as production coverage.

## Selector Trust States

Use these states:

- `legacy_testid_untrusted`
- `missing`
- `ambiguous`
- `dynamic`
- `label_only`
- `new_selector_pending_runtime_check`
- `verified_selector`

Old `testID` values are not readiness. Existing Maestro flows that use IDs are legacy coverage until verified.

## Priority

Prioritize:

- P0: launch, auth, navigation shell, data loss, purchase, account/security-visible failures.
- P1: main CRUD, forms, high-use lists, permissions, sync/offline, critical games.
- P2: secondary screens, settings, filters, stats, non-critical modals.
- P3: rare branches, help/about, low-risk cosmetic paths.

Start with:

```text
design-system-v2/components/screen
auth
notifications
activities
budget
books
places
workout
games/Scrabble
games/SequenceGames
games/LogicGames
```

## Report Summary Format

Use concise summaries:

```text
Target: features/budget
Screens: 86
Surfaces: 420
Jest evidence: strong
Maestro executable: 0
Maestro drafts: 0
Ignored legacy testIDs: 38
Blocked: 54
Top blockers: missing verified selectors, missing seed data, unknown destructive side effects
Next: add selectors to create/edit forms, define budget seed fixture, generate drafts
```
