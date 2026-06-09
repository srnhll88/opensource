# Screen Migration Checklist

Use this checklist for each migration wave.

## 1. Preflight

1. Generate the current candidate summary:
   - `node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature=<feature> --refresh --limit=12`
2. Read the feature-local migration tracker when present:
   - `features/<feature>/SCREEN_MIGRATION.md`
3. Read the current shared shell exports:
   - `design-system-v2/components/screen/index.ts`
   - `design-system-v2/components/screen/index.ts`
4. Read the current component ownership decisions:
   - `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md`
5. Run the UI audit on the same slice before editing:
   - `node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js --mode=report --dirs=features/<feature>,design-system-v2/components/screen,design-system-v2/components/screen --fail-on=none`

## 2. Batch selection

Pick a small batch that shares the same migration shape.

Prefer:

- one feature family at a time
- one archetype at a time
- screens whose recommended target is a shared template rather than raw `Screen`
- screens with the same recurring shell problem

Avoid mixing:

- gameplay, map, or timeline special cases
- template migration and unrelated product rewrites
- too many screens to verify in one pass

## 3. Shell decision

For each screen:

1. Confirm whether the recommended target is a shared template or raw `Screen`.
2. Keep feature body logic intact unless the shell change exposes a real bug.
3. Prefer the existing shared templates exported by `design-system-v2/components/screen/index.ts`:
   - `ListScreen`
   - `DashboardScreenTemplate`
   - `DetailScreenTemplate`
   - `FormScreenTemplate`
   - `SettingsScreenTemplate`
   - `StatsScreenTemplate`
4. Use raw `design-system-v2/components/screen/Screen` only when the screen does not fit an existing shared template.

## 4. Shared-first rule

If the same issue appears across multiple screens, fix the shared layer first:

- `design-system-v2/components/screen`
- `design-system-v2/components/screen`
- `design-system-v2/components/primitives`
- `design-system-v2/forms`
- `design-system-v2/theme`
- `design-system-v2/tokens`
- `design-system-v2/hooks`
- `design-system-v2/utils`
- `design-system-v2/accessibility`
- `design-system-v2/animations`

Do not patch ten screens when the defect belongs in one shared template or one design-system-v2 primitive.

## 5. Import and ownership rules

- Prefer barrel imports from `design-system-v2/components/screen` and `design-system-v2/forms`.
- Do not introduce new feature-local shell wrappers when `Screen` or a shared template already solves the problem.
- Treat `SafeView`, `SafeFrame`, and wrapper-style legacy imports from the ownership map as migration debt, not new target APIs.
- Use `COMPONENT_OWNERSHIP_MAP.md` to decide the canonical import path when the old and new paths both still exist in the repo.

## 6. Verification

Minimum verification for every batch:

1. `node .agents/skills/screen-system-migrator/scripts/summarize_screen_migration.js --feature=<feature> --limit=12`
2. `node .agents/skills/design-system-compat-auditor/scripts/run_design_system_audit.js --mode=report --dirs=features/<feature>,design-system-v2/components/screen,design-system-v2/components/screen --fail-on=none`
3. Run the smallest targeted type or test checks available for the touched screens

If broad repo checks still fail because of older unrelated debt, only block the batch on errors that mention the touched screens, touched templates, or touched design-system files.

## 7. Tracker sync

Before closing the batch:

1. Update `features/<feature>/SCREEN_MIGRATION.md` when the feature owns one
2. Keep the migration counts and notes consistent with the actual shell/template state in the code
3. Capture new shared-template gaps separately from screen-local debt

## 8. Stop conditions

Stop and reconsider the batch when:

- the screen clearly belongs on raw `Screen`, not a shared template
- a missing shared-template capability is forcing ugly local hacks
- the migration requires a reusable shared primitive that does not exist yet
- the screen has feature-local defects too large to fix safely inside the current wave

When that happens, add or fix the shared capability first, then return to the screen batch.
