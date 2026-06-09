# Component ownership map

## Shell owners

### `design-system-v2/components/screen/Screen.tsx`

Owns:

- safe-area framing for standard screens
- primary scroll ownership
- reserved bottom slot semantics
- shell-level keyboard-safe layout
- shell-level interaction with measured bottom chrome

Must not be bypassed by local padding hacks.

### `design-system-v2/components/GlassTabBar.tsx`

Owns:

- tab navigation chrome
- measured bottom navigation height
- handoff of that measurement to shell owners
- shared bottom-tab navigator defaults via `createMemoTabBarRenderer` and `MEMO_BOTTOM_TAB_NAVIGATOR_SCREEN_OPTIONS`

## Interaction owners

### `design-system-v2/components/AppPressable.tsx`

Owns:

- accessible press defaults for custom surfaces
- consistent DS-level press affordance

### `design-system-v2/components/AppIconAction.tsx`

Owns:

- accessible icon-only actions
- header and utility action consistency
- a replacement path for missing or drifted icon-action owners

## Template owners

### `shared/templates/ListScreen.tsx`

Owns standard browse/search/list composition.

### `shared/templates/FormScreenTemplate.tsx`

Owns standard create/edit form composition and commit action placement.

### `shared/templates/DashboardScreenTemplate.tsx`

Owns dashboard/root composition without card mosaics.

### `shared/templates/BottomActionBar.tsx`

Owns persistent standard-screen bottom CTA layout.

### `shared/templates/HeaderActionGroup.tsx`

Owns mobile-safe header action visibility and overflow handoff.
