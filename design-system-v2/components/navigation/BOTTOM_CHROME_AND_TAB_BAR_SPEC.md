# Bottom chrome and tab bar spec

Codex should harden the repo's bottom-navigation contract.

## Required outcomes

- one measured bottom-chrome owner
- shell-level handoff of the measured value
- feature-local components should not guess tab-bar height
- bottom CTA and FAB coexistence rules should be explicit
- all feature tab navigators should converge on the same contract
- shared tab navigators should prefer `createMemoTabBarRenderer` and `MEMO_BOTTOM_TAB_NAVIGATOR_SCREEN_OPTIONS`

## Required checks

- small phone with tab bar
- tabbed form with keyboard open
- tabbed screen with shared bottom CTA
- tabbed screen with sheet or modal open
- dense surface with tab bar hidden or shown
