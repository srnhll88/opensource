# Design System V2 Component Refactor Tracker

This file is the working tracker for the `design-system-v2/components` cleanup and enhancement pass.

Governance documents:

- `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md`

Component inventory at the time of creation:

- `127` component `.tsx` files
- `7` barrel/support `.ts` files

## Status Rules

- Use `[ ]` for pending work.
- Use `[x]` only when the component is fully reviewed, fixed, enhanced, polished, and validated against the full gate below.
- Keep short notes inline if a component is blocked, legacy-only, or needs follow-up.

## Ownership Labels

- `canonical`: main implementation for a generic capability
- `variant`: specialized or premium implementation with a qualified name
- `wrapper`: compatibility file that forwards to the canonical implementation
- `legacy`: compatibility-only surface that should not receive new feature work
- `internal`: tooling or support surface, not part of the preferred public API

## Completion Gate For A Component

- It uses the cleaned `tokens`, `theme`, `utils`, `hooks`, `animations`, and `accessibility` layers correctly wherever those foundations are relevant.
- Hardcoded colors, spacing, radius, motion, shadows, icon sizing, and typography are removed unless there is a clear platform-specific reason.
- It is fully responsive across small phones, large phones, tablets, split-screen, and dynamic text scaling where relevant.
- It behaves correctly on both Android and iOS, including safe touch targets, platform visual differences, and keyboard/safe-area behavior where applicable.
- Reduced motion, screen-reader behavior, semantic roles, labels, focus treatment, and contrast are handled correctly when the component animates or handles interaction.
- The component API is coherent: no duplicate ownership, no legacy-only patterns in the canonical implementation, and no broken links with `forms`, `screen`, or `premium`.
- Visual quality is part of the gate: the component should be deliberate, polished, and worthy of being the canonical design-system surface, not just type-safe.
- Any affected exports, compatibility wrappers, docs, and related support files are updated.

## Non-Negotiable Rule

- A component is not considered complete just because it type-checks.
- A component is complete only when it is the best canonical version we can reasonably ship now: advanced, comprehensive, visually polished, responsive, accessible, and fully integrated with the foundation folders.

## Phase Progress

- [x] Phase -1: Ownership map and duplicate decisions
- [ ] Phase 0: Barrels and support files
- [x] Phase 1: Foundation primitives and low-level surfaces
- [x] Phase 2: Core actions and simple display
- [x] Phase 3: Inputs and selectors
- [x] Phase 4: Navigation, overlay, and transient surfaces
- [x] Phase 5: Layout, collection, and data surfaces
- [x] Foundation reuse audit for completed Phase 1-5 components
- [x] Phase 6: Media, charts, and rich interaction
- [x] Phase 7: Screen system
- [x] Phase 8: Internal, tooling, and legacy review

## Foundation Audit Notes

- Completed before Phase 6: removed direct `expo-haptics` runtime usage from completed Phase 1-5 files and routed those interactions through the shared haptic layer with screen-reader gating.
- Completed before Phase 6: replaced remaining alpha-string color concatenations in completed Phase 1-5 files with `withOpacity`.
- Remaining `TouchableOpacity` usage in completed phases is tracked as component-level interaction debt, not a cross-folder compatibility blocker; it should be reduced during the component-specific polish passes instead of unsafe bulk replacement.

## Phase -1: Ownership Map And Duplicate Decisions

- [x] Define canonical ownership and folder contracts in `design-system-v2/components/COMPONENT_OWNERSHIP_MAP.md`
- [x] Assign target role `canonical` to `design-system-v2/components/primitives/FocusRing.tsx`
- [x] Assign target role `wrapper` to `design-system-v2/components/FocusRing.tsx`
- [x] Assign target role `canonical` to `design-system-v2/components/screen/InlineHeader.tsx`
- [x] Assign target role `wrapper` to `design-system-v2/components/InlineHeader.tsx`
- [x] Assign target role `canonical` to `design-system-v2/components/screen/Screen.tsx` for screen shells
- [x] Assign target role `legacy` to `design-system-v2/components/SafeView.tsx`
- [x] Assign target role `legacy` to `design-system-v2/components/screen/SafeFrame.tsx`
- [x] Assign target role `canonical` to `design-system-v2/forms/advanced/FormWizard.tsx`
- [x] Assign target role `legacy` to `design-system-v2/forms/FormWizard.tsx`
- [x] Confirm dependency direction: `forms -> components` allowed, `components -> forms` forbidden

## Phase 0: Barrels And Support Files

- [ ] `design-system-v2/components/index.ts` - canonical `InlineHeader` and `FocusRing` exports aligned; full barrel review pending
- [ ] `design-system-v2/components/charts/index.ts`
- [ ] `design-system-v2/components/charts/types.ts`
- [ ] `design-system-v2/components/charts/utils.ts`
- [ ] `design-system-v2/components/primitives/index.ts`
- [ ] `design-system-v2/components/screen/index.ts`
- [ ] `design-system-v2/components/screen/types.ts`

## Phase 1: Foundation Primitives And Low-Level Surfaces

- Foundation batch checkpoint: Phase 1 foundation surfaces are now fully reviewed, enhanced against the current gate, and validated together as one isolated batch.
- [x] `design-system-v2/components/Box.tsx` - canonical layout primitive now routes interaction, glass, glow, motion, and accessibility state through the cleaned foundation layers with responsive tokenized styling
- [x] `design-system-v2/components/Text.tsx` - typography, animated helpers, and content affordances now preserve readability, reduced-motion behavior, and stronger accessibility semantics
- [x] `design-system-v2/components/Icon.tsx` - icon rendering and animated/decorative helpers now respect motion accessibility, forward state cleanly, and avoid duplicate accessible wrappers
- [x] `design-system-v2/components/Pressable.tsx` - canonical interaction wrapper now uses token-backed touch targets, merged accessibility state, shared haptics, and non-accessible decorative overlays
- [x] `design-system-v2/components/Stack.tsx` - stack primitives now preserve mixed children safely, keep decorative dividers out of accessibility, and align motion behavior with reduced-motion and screen-reader contexts
- [x] `design-system-v2/components/Divider.tsx` - divider visuals now use the canonical blur/motion path while remaining fully decorative to accessibility services
- [x] `design-system-v2/components/Center.tsx` - responsive centering now flows through shared responsive utilities with safer inline sizing and non-destructive size fallbacks
- [x] `design-system-v2/components/Spacer.tsx` - spacer is now a clean token-driven responsive primitive with no accessibility noise
- [x] `design-system-v2/components/Flex.tsx` - flex helpers now delegate duplicate primitives to canonical implementations and suppress non-essential motion for reduced-motion and assistive contexts
- [x] `design-system-v2/components/AspectRatio.tsx` - canonical aspect-ratio primitive now supports responsive ratios, forwarded refs, and token-aligned fallback surfaces
- [x] `design-system-v2/components/Container.tsx` - container now uses responsive token padding, safer clipping, and accessibility-aware glass/border treatments
- [x] `design-system-v2/components/BlurView.tsx` - blur wrapper now clamps intensity safely and adapts to reduced transparency, screen-reader, and motion constraints
- [x] `design-system-v2/components/Card.tsx` - card surface now uses the canonical blur/surface stack, safer interaction sizing, and stronger accessible loading/press semantics
- [x] `design-system-v2/components/FocusRing.tsx` - deprecated wrapper now stays non-invasive while forwarding to the canonical primitive focus ring implementation
- [x] `design-system-v2/components/primitives/Surface.tsx` - base surface now uses the canonical blur foundation with accessibility-safe motion handling
- [x] `design-system-v2/components/primitives/InteractiveSurface.tsx` - interactive surface now composes focus ring, haptics, motion accessibility, and token-backed minimum sizing coherently
- [x] `design-system-v2/components/primitives/FocusRing.tsx` - canonical focus ring is token-driven, accessibility-aware, and uses safer ring geometry
- [x] `design-system-v2/components/primitives/FieldShell.tsx` - field shell now forwards field semantics correctly, uses tokenized sizing, and announces new errors for assistive technologies

## Phase 2: Core Actions And Simple Display

- First action/display checkpoint: `Button`, `IconButton`, `Badge`, `Chip`, `Avatar`, `AvatarGroup`, and `ProgressBar` are now integrated with the cleaned blur/haptic/accessibility foundations and validated together as a grouped hotspot slice.
- [x] `design-system-v2/components/Button.tsx` - primary action surface now uses foundation-aligned motion gating, canonical blur treatment, safer decorative accessibility, and token-backed minimum touch sizing
- [x] `design-system-v2/components/IconButton.tsx` - icon action surface now routes glass/tooltips through the canonical blur wrapper, respects accessibility motion constraints, and maintains token-backed touch targets and live loading semantics
- [x] `design-system-v2/components/Alert.tsx` - alert banners now use motion-aware entry/exit behavior, token-backed spacing, polite alert semantics, and dismiss interactions aligned with shared haptics
- [x] `design-system-v2/components/Badge.tsx` - status, shimmer, glass, and dismiss interactions now use shared theme/accessibility/haptic foundations and keep decorative layers out of assistive output
- [x] `design-system-v2/components/Chip.tsx` - chip interactions now use shared haptics, canonical blur, stronger live/loading semantics, and safer removable-chip touch targets
- [x] `design-system-v2/components/Avatar.tsx` - avatar visuals now use theme-driven contrast, motion-aware status behavior, and stronger interactive accessibility semantics
- [x] `design-system-v2/components/AvatarGroup.tsx` - avatar group overflow controls now have clean labels/hints, motion-aware expansion behavior, and the broken collapse label path is corrected
- [x] `design-system-v2/components/Breadcrumb.tsx` - breadcrumb navigation now uses cleaner accessibility labels, motion-aware entry, and decorative separators hidden from assistive output
- [x] `design-system-v2/components/EmptyState.tsx` - empty-state layouts now expose clearer loading and summary semantics while keeping icon chrome decorative and button width responsive to assistive contexts
- [x] `design-system-v2/components/ErrorState.tsx` - error surfaces now gate motion through accessibility settings and expose alert semantics for assistive technologies
- [x] `design-system-v2/components/ErrorBoundary.tsx` - error boundary fallback now uses token-backed spacing, alert semantics, and accessible retry affordances
- [x] `design-system-v2/components/OfflineStatus.tsx` - offline and sync surfaces now use valid text variants, motion-aware status transitions, and polite live alert semantics
- [x] `design-system-v2/components/ProgressBar.tsx` - progress surface now uses canonical blur/haptic foundations, accessibility progress semantics, and motion gating that respects the broader accessibility snapshot
- [ ] `design-system-v2/components/CircularProgress.tsx`
- [x] `design-system-v2/components/CircularProgress.tsx` - circular progress now respects motion accessibility in determinate and indeterminate modes and exposes proper progress semantics
- [x] `design-system-v2/components/SkeletonCard.tsx` - skeleton card now disables motion for assistive contexts and exposes consistent loading semantics
- [x] `design-system-v2/components/SkeletonComposer.tsx` - skeleton helpers now align base shimmer behavior with the accessibility snapshot and hide decorative skeleton shapes from assistive output
- [x] `design-system-v2/components/AnimatedGradientBg.tsx` - animated gradients now shut off correctly for assistive contexts and keep decorative layers non-interactive and non-accessible
- [x] `design-system-v2/components/Watermark.tsx` - watermark overlays now stay decorative, theme-aware, and automatically suppress themselves for screen-reader contexts
- [x] `design-system-v2/components/Image.tsx` - image loading/error chrome now respects motion accessibility and keeps overlays decorative while preserving image semantics
- [x] `design-system-v2/components/CachedImage.tsx` - cached image and avatar fallbacks now expose cleaner image semantics for assistive technologies

## Phase 3: Inputs And Selectors

- [x] `design-system-v2/components/Input.tsx` - input runtime now routes motion, transparency, haptics, helper/error announcements, icon affordances, and autocomplete motion through the cleaned accessibility and interaction foundations
- [x] `design-system-v2/components/InputDialog.tsx` - input dialog now uses modal accessibility semantics, reduced-motion-aware transitions, and clean field/button labels without exposing the backdrop as a second focus target
- [x] `design-system-v2/components/SearchBar.tsx` - search bar now aligns blur, motion, cancel affordances, and haptic feedback with the shared accessibility snapshot and transparency rules
- [x] `design-system-v2/components/AutoComplete.tsx` - autocomplete now gates focus/dropdown motion for assistive contexts, merges helper/error messaging into the field contract, and keeps visual wrappers decorative
- [x] `design-system-v2/components/Dropdown.tsx` - dropdown now uses shared haptics, combobox semantics, live helper/error messaging, assistive-motion gating, and reduced-transparency-safe overlay treatment across trigger, modal, and option rows
- [x] `design-system-v2/components/MultiSelect.tsx` - multiselect now matches the canonical control contract with shared haptics, assistive-motion gating, live helper/error messaging, and accessibility-aware option and modal surfaces
- [x] `design-system-v2/components/NumberInput.tsx` - number input now uses correct delayed hold-to-repeat behavior, reduced-motion-aware button feedback, shared helper/error live regions, and stronger increment/decrement semantics
- [x] `design-system-v2/components/PhoneInput.tsx` - phone input now uses foundation haptics, reduced-motion-aware picker presentation, repaired flag rendering, and cleaner field and country-picker accessibility semantics
- [x] `design-system-v2/components/PinInput.tsx` - pin input now exposes one semantic input target, keeps digit boxes presentation-only, respects assistive-motion settings, and fixes the secure glyph path
- [x] `design-system-v2/components/TagInput.tsx` - tag input now provides warning feedback on rejected additions, richer field hints, and live helper/error announcements while keeping suggestion actions clearly labeled
- [x] `design-system-v2/components/Checkbox.tsx` - checkbox selection chrome now uses shared haptics, full accessibility snapshot motion gating, merged control semantics, and polite/assertive helper messaging without duplicate accessible label targets
- [x] `design-system-v2/components/Radio.tsx` - radio surfaces now suppress non-essential motion for assistive contexts, merge descriptive hinting into the semantic target, and keep decorative ripple/glow layers out of the assistive path
- [x] `design-system-v2/components/Switch.tsx` - switch behavior now uses shared haptics, full accessibility snapshot motion gating, merged label semantics, and live helper/error messaging aligned with the control state
- [x] `design-system-v2/components/Slider.tsx` - slider now exposes adjustable accessibility actions, shared haptics, assistive-motion gating, and live helper/error messaging while keeping gesture and visual polish intact
- [x] `design-system-v2/components/Stepper.tsx` - stepper now uses typed progress/checkmark animation surfaces, shared reduced-motion and screen-reader gating, repaired gradient typing, and stronger step navigation semantics
- [x] `design-system-v2/components/Rating.tsx` - rating now uses shared haptics, assistive-motion gating, typed gradient fills, repaired wrapper semantics, and accessible helper/error announcements
- [x] `design-system-v2/components/ColorPicker.tsx` - color picker now uses the accessibility snapshot for motion gating, safer clipboard handling, clearer swatch and palette semantics, and live helper/error messaging
- [x] `design-system-v2/components/FileUpload.tsx` - file upload now uses shared haptic feedback, clearer upload/remove semantics, accessible preview and action targets, and busy-state-aware upload affordances
- [x] `design-system-v2/components/SegmentedControl.tsx` - segmented control now follows shared accessibility snapshot motion rules, keeps tab semantics coherent, and animates its indicator through the same reduced-motion contract as the rest of the control layer
- [x] `design-system-v2/components/DatePicker.tsx` - date picker now uses typed animation surfaces, shared haptic/runtime hooks, live helper messaging, transparency-aware glass treatment, and non-focusable modal backdrops
- [x] `design-system-v2/components/TimePicker.tsx` - time picker now aligns typed transforms and gradients with the foundation layer while adding shared haptics, live helper messaging, and accessibility-safe modal presentation
- [x] `design-system-v2/components/DateTimePicker.tsx` - date-time picker now follows the shared typed animation contract, foundation haptics, live helper messaging, and accessibility-safe modal/backdrop behavior across both selection steps
- [x] `design-system-v2/components/DateRangePicker.tsx` - date range picker now uses shared haptics, transparency-aware glass treatment, live helper/error announcements, and non-focusable backdrops with modal semantics
- [x] `design-system-v2/components/Calendar.tsx` - calendar now respects the shared accessibility snapshot for layout transition paths while keeping the broader interactive surface aligned with tokenized haptics and navigation semantics

## Phase 4: Navigation, Overlay, And Transient Surfaces

- [x] `design-system-v2/components/ActionSheet.tsx` - action sheet now uses accessibility-aware bottom-sheet composition, reduced-motion-safe item feedback, stronger multi-select semantics, and safer cancel affordances
- [x] `design-system-v2/components/BottomSheet.tsx` - bottom sheet now clamps glass/transparency behavior to accessibility settings, improves modal semantics, and keeps keyboard/backdrop behavior mobile-safe
- [x] `design-system-v2/components/Drawer.tsx` - drawer now uses responsive width clamping, improved modal labeling, reduced-motion-safe transitions, and a safer backdrop dismissal path
- [x] `design-system-v2/components/Modal.tsx` - modal now respects reduced motion and reduced transparency across backdrop and glass surfaces while keeping scroll and modal semantics coherent
- [x] `design-system-v2/components/Popover.tsx` - popover now uses viewport-aware fallback placement, token-backed menu sizing, safer modal dismissal, and clearer action semantics
- [x] `design-system-v2/components/Tooltip.tsx` - tooltip now respects the full accessibility snapshot, fixes premium arrow/background rendering, and separates interactive content from backdrop dismissal correctly
- [x] `design-system-v2/components/ContextMenu.tsx` - context menu now uses accessibility-aware long-press haptics, viewport-safe anchoring, modal menu semantics, and safer dismissal on small screens
- [x] `design-system-v2/components/CommandPalette.tsx` - command palette now uses responsive modal sizing, assistive-motion-aware interactions, deduplicated recent results, and cleaner transient-surface semantics
- [x] `design-system-v2/components/Toast.tsx` - toast visuals now follow the shared accessibility snapshot, transparency-safe glass treatment, foundation haptics, and valid token/text contracts
- [x] `design-system-v2/components/ToastProvider.tsx` - toast queueing now passes through real animation/position settings, uses shared haptics and accessibility announcements, and keeps stacked dismiss behavior consistent
- [x] `design-system-v2/components/Tabs.tsx` - tabs now use shared haptics, screen-reader-aware motion gating, active-tab auto-scrolling for small screens, and transparency-safe glass styling
- [x] `design-system-v2/components/BottomBar.tsx` - bottom navigation now uses proper tab semantics, transparency-safe glass treatment, assistive-motion gating, and safer badge/indicator accessibility
- [x] `design-system-v2/components/GlassTabBar.tsx` - tab-bar animations now use typed transform contracts and no longer block the showcase/navigation compile path
- [x] `design-system-v2/components/StickyBottomBar.tsx` - sticky action bars now use shared haptics, full accessibility snapshot motion gating, transparency-safe blur, and stable typed slide/gradient contracts
- [x] `design-system-v2/components/SpeedDial.tsx` - speed dial now respects safe-area positioning, assistive-motion rules, hidden-action accessibility, and safer overlay dismissal behavior
- [x] `design-system-v2/components/FAB.tsx` - fab animations now use typed transform contracts and no longer block the showcase/navigation compile path
- [x] `design-system-v2/components/PullToRefresh.tsx` - pull-to-refresh now has a cleaner native refresh contract, real refresh labels, and reduced dead code around the indicator wrapper
- [x] `design-system-v2/components/InlineHeader.tsx` - deprecated wrapper stays compatibility-safe while the canonical screen header now has stronger alignment, semantics, and back-action behavior
- [x] `design-system-v2/components/KeyboardAwareView.tsx` - keyboard-aware wrapper now uses safer iOS keyboard inset behavior, better tap-dismiss scrolling, and cleaner safe-area-aware offsets
- [x] `design-system-v2/components/SafeView.tsx` - legacy safe view now respects accessibility announcements, motion/transparency-safe blur handling, and cleaner typed animation contracts while staying backward compatible

## Phase 5: Layout, Collection, And Data Surfaces

- [x] `design-system-v2/components/Accordion.tsx` - accordion sections now use shared accessibility snapshot rules, safer blur/gradient handling, token-backed touch targets, and cleaner disclosure semantics
- [x] `design-system-v2/components/Collapsible.tsx` - collapsible sections now use shared haptics, assistive-motion-aware timing, token-backed header sizing, and hidden-content accessibility control
- [x] `design-system-v2/components/List.tsx` - list surfaces now gate entrance motion through accessibility settings, use safe-area-aware padding, transparency-safe glass headers, and cleaner refresh behavior
- [x] `design-system-v2/components/Grid.tsx` - grid and grid items now gate stagger/gap/layout motion through the accessibility snapshot, keep glass effects transparency-safe, and preserve token-backed responsive layout behavior without decorative accessibility noise
- [x] `design-system-v2/components/Table.tsx` - table rows now use responsive column sizing, richer row summaries, shared haptics for interactive rows, and clearer horizontal-scroll accessibility hints
- [x] `design-system-v2/components/DataGrid.tsx` - data grid headers and rows now expose stronger sorting and row semantics, responsive column sizing, shared haptics, and empty/loading states that read clearly across mobile form factors
- [x] `design-system-v2/components/VirtualList.tsx` - virtual list now uses a safer native scroll contract, correct optional header/footer/separator rendering, valid list accessibility roles, and cleaned imperative scrolling without the broken reanimated event bridge
- [x] `design-system-v2/components/InfiniteScroll.tsx` - infinite scroll now uses threshold-driven loading with a stable scroll-to-top affordance, safe-area-aware footer spacing, shared haptics, and accessibility-aware motion handling
- [x] `design-system-v2/components/SortableList.tsx` - sortable list now has a fixed transform contract, accessibility-aware drag motion and haptics, minimum drag-handle touch targets, and better empty/header/footer rendering
- [x] `design-system-v2/components/SwipeableRow.tsx` - swipe rows now respect reduced-motion and screen-reader contexts, keep swipe actions touch-target safe, and expose clearer action semantics across left and right swipe menus
- [x] `design-system-v2/components/MasterDetail.tsx` - master/detail now uses motion-aware transitions, a real phone back affordance, accessible empty-detail messaging, and cleaner panel semantics on tablet and phone layouts
- [x] `design-system-v2/components/TreeView.tsx` - tree view now uses token-backed touch targets, animated child expansion, shared selection haptics, clearer expand/collapse hints, and safer selected-state styling
- [x] `design-system-v2/components/Timeline.tsx` - timeline items now use shared accessibility and haptic hooks, motion-aware interaction wrappers, progress summaries, and touch-target-safe expansion controls
- [x] `design-system-v2/components/Pagination.tsx` - pagination controls now use shared haptics, token-backed touch targets, explicit disabled semantics, and clearer previous/next accessibility messaging
- [x] `design-system-v2/components/advanced/TableCell.tsx` - advanced table cells now use token-backed sizing, shared haptics, responsive input sizing, live error messaging, and more accurate interactive versus read-only semantics
- [x] `design-system-v2/components/advanced/TableHeader.tsx` - advanced table headers now use shared haptics, motion/transparency-aware overlays, token-backed target sizing, and clearer sorting/filter/menu accessibility

## Phase 6: Media, Charts, And Rich Interaction

- [x] `design-system-v2/components/AI.tsx` - AI interaction surfaces now use shared haptics with screen-reader gating, Pressable-based actions, tokenized code-block surfaces, reduced-motion-safe streaming/typing behavior, and cleaner search/feedback accessibility
- [x] `design-system-v2/components/Carousel.tsx` - carousel now uses live viewport sizing, reduced-motion-aware autoplay, adjustable accessibility actions, overlay indicator polish, and shared haptic gating
- [x] `design-system-v2/components/CountdownTimer.tsx` - countdown timer now uses responsive sizing, urgency-aware surface styling, progress feedback, completion announcements, and reduced-motion-safe emphasis motion
- [x] `design-system-v2/components/FileUpload.tsx` - file upload now supports real document picking, size validation, responsive previews, shared haptic gating, and pressable/token-driven upload surfaces
- [x] `design-system-v2/components/ImageViewer.tsx` - image viewer now uses token/theme-driven lightbox surfaces, shared haptics, reduced-motion-safe modal presentation, responsive controls, and stronger modal semantics
- [x] `design-system-v2/components/Onboarding.tsx` - onboarding surfaces now use responsive coach-mark placement, tokenized overlay scrims, motion-aware reveal behavior, safer provider persistence, and shared haptic-friendly CTA surfaces
- [x] `design-system-v2/components/Celebration.tsx` - celebration overlays now use responsive viewport sizing, theme-driven palettes, shared haptics, accessibility-hidden decoration layers, and reduced-motion-aware particle intensity
- [x] `design-system-v2/components/CelebrationProvider.tsx` - celebration presets now derive from the shared theme palette, clear scheduled timers safely, and stop hardcoding independent color systems
- [x] `design-system-v2/components/Chart.tsx` - charts now use responsive width resolution, shared palette utilities, reduced-motion-aware tooltip animation, accessibility-aware haptic gating, and cleaner theme-driven tooltip surfaces
- [x] `design-system-v2/components/PieChart.tsx` - standalone pie charts now use responsive sizing, shared chart palettes, tokenized legend chips, and a clearer donut center summary
- [x] `design-system-v2/components/charts/BarChartRenderer.tsx` - validated against the refreshed chart foundation and shared palette helpers
- [x] `design-system-v2/components/charts/ChartGrid.tsx` - grid and axis overlays now include safer responsive label sizing and stay aligned with the shared chart utilities
- [x] `design-system-v2/components/charts/ChartLegend.tsx` - legend chips now use tokenized surface/border treatment and clearer accessibility labeling
- [x] `design-system-v2/components/charts/ChartTooltip.tsx` - tooltip overlays now use live viewport bounds, reduced-motion-aware animation, reduced-transparency fallback behavior, and theme-driven elevation color
- [x] `design-system-v2/components/charts/LineChartRenderer.tsx` - validated against the refreshed chart foundation and shared palette helpers
- [x] `design-system-v2/components/charts/PieChartRenderer.tsx` - pie slice labels now use readable contrast-aware text colors and the shared palette utilities
- [x] `design-system-v2/components/charts/ScatterChartRenderer.tsx` - validated against the refreshed chart foundation and shared palette helpers

## Phase 7: Screen System

- [x] `design-system-v2/components/screen/Screen.tsx` - screen runtime now uses the shared accessibility announcement/haptic hooks, respects reduced transparency in bottom overlays, and hides decorative backgrounds from accessibility
- [x] `design-system-v2/components/screen/ScreenProvider.tsx` - screen context now reads from the shared accessibility snapshot runtime instead of maintaining a separate reduce-motion listener path
- [x] `design-system-v2/components/screen/ScreenBackground.tsx` - background rendering now falls back cleanly when transparency reduction is enabled and keeps decorative layers non-accessible
- [x] `design-system-v2/components/screen/ScreenStates.tsx` - state overlays now respect reduced motion/transparency and use theme-driven elevation color instead of hardcoded shadow color
- [x] `design-system-v2/components/screen/CollapsibleHeader.tsx` - collapsible headers now respect reduced motion/transparency, keep blur layers decorative-only, and use theme-driven glass overlays instead of hardcoded opacity surfaces
- [x] `design-system-v2/components/screen/DynamicHeader.tsx` - dynamic headers now use accessibility-aware hide/blur behavior and tokenized glass overlays instead of hardcoded rgba values
- [x] `design-system-v2/components/screen/InlineHeader.tsx` - canonical inline header remains aligned with shared haptics and screen-reader-safe back behavior
- [x] `design-system-v2/components/screen/HeroSection.tsx` - hero sections now disable parallax when motion reduction is enabled, use tokenized overlay colors, and keep decorative media out of accessibility flow
- [x] `design-system-v2/components/screen/AnimatedListItem.tsx` - staggered list animation now respects reduced motion and falls back cleanly to static rendering
- [x] `design-system-v2/components/screen/KeyboardAwareContainer.tsx` - keyboard-aware container remains validated against the refreshed screen context/runtime
- [x] `design-system-v2/components/screen/SmartScrollView.tsx` - scroll wrapper remains validated against the refreshed screen context/runtime
- [x] `design-system-v2/components/screen/SafeFrame.tsx` - deprecated safe-area wrapper now keeps manual safe-area fillers decorative-only while remaining compatibility-safe

## Phase 8: Internal, Tooling, And Legacy Review

- [x] `design-system-v2/components/ComponentPlayground.tsx` - playground now has stronger preview framing, reset/copy prop tooling, tokenized code-style props output, and shared haptic/accessibility behavior
- [x] `design-system-v2/components/KeyboardAwareView.tsx` - legacy keyboard wrapper now respects screen-reader dismissal constraints while staying compatibility-safe for existing feature screens
- [x] `design-system-v2/components/index.ts` - root barrel now exposes clearer canonical/legacy aliases for screen and keyboard-safe surfaces without breaking existing exports

## Notes On Duplicate Or Legacy-Looking Surfaces

- `design-system-v2/components/primitives/FocusRing.tsx` has target role `canonical`. `design-system-v2/components/FocusRing.tsx` has target role `wrapper`.
- `design-system-v2/components/screen/InlineHeader.tsx` has target role `canonical`. `design-system-v2/components/InlineHeader.tsx` has target role `wrapper`.
- `design-system-v2/components/screen/Screen.tsx` has target role `canonical` for screen shells. `design-system-v2/components/SafeView.tsx` and `design-system-v2/components/screen/SafeFrame.tsx` have target role `legacy`.
- `design-system-v2/forms/advanced/FormWizard.tsx` has target role `canonical`. `design-system-v2/forms/FormWizard.tsx` is now the legacy compatibility wrapper and `design-system-v2/forms/legacy/LegacyFormWizard.tsx` holds the legacy implementation.
- `design-system-v2/premium/NeonButton.tsx`, `design-system-v2/premium/GlassCard.tsx`, and `design-system-v2/premium/SpotlightCard.tsx` are variants, not alternate generic owners.
- `design-system-v2/components/ComponentPlayground.tsx` is internal tooling and must stay compatible with the cleaned public API.

## Validation State

- [x] `npx tsc -p tsconfig.design-system-v2.json --pretty false` passes for the full `design-system-v2` package.
- [x] Consumer audit found no active runtime usage of deprecated `SafeView`, `LegacyFormWizard`, `LegacyKeyboardAwareView`, `LegacySafeFrame`, or root `FocusRing` imports outside documentation text. The only real code hit in the showcase was migrated to the canonical primitive import.
