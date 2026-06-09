# Screen component refactor spec

Codex should treat `Screen` as the canonical shell owner.

## Required outcomes

- `Screen` becomes the single default owner for standard screen safe-area framing
- bottom padding is derived from measured bottom chrome, not local guesses
- reserved bottom slot remains the standard path for persistent CTAs
- feature-local wrappers stop duplicating shell math

## Specific refactor goals

1. keep compatibility, but reduce encouragement of legacy `hasBottomBar` style escape hatches
2. minimize implicit heuristics such as trying to detect standalone FABs from children
3. prefer explicit shell inputs over inference
4. ensure keyboard + tab bar + bottom action coexistence is part of verification
5. keep standard-shell behavior simple enough that templates can compose on top of it cleanly
