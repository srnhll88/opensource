# Performance and Quality Baseline

This document records the starting point for public maintainers. The goal is not
to claim perfection; the goal is to make improvement measurable.

## Current quality checks

| Check              | Command               | Current status                                 |
| ------------------ | --------------------- | ---------------------------------------------- |
| Lint               | `npm run lint`        | Local gate                                     |
| TypeScript         | `npm run typecheck`   | Local gate                                     |
| Unit tests         | `npm test`            | 196 passing, 1 skipped in the latest local run |
| i18n parity        | `npm run i18n:check`  | Local gate                                     |
| Docs command check | `npm run verify:docs` | Local gate                                     |

## Coverage baseline

The current coverage baseline is intentionally low because the starter contains
many production-ready modules and only a subset has focused tests today.

Latest local coverage run:

```text
Statements: 7.26%
Branches:   5.82%
Functions:  5.42%
Lines:      7.47%
```

Coverage is reported in CI, but strict threshold enforcement is opt-in while the
public baseline improves.

To enforce the stricter threshold locally:

```bash
ENFORCE_COVERAGE_THRESHOLDS=1 npm run test:coverage
```

## Improvement targets

| Timeframe | Target                                                     |
| --------- | ---------------------------------------------------------- |
| 1 month   | add tests for notification helpers and setup scripts       |
| 3 months  | raise line coverage above 20%                              |
| 6 months  | raise line coverage above 40% and enforce thresholds in CI |

## Performance checks

Run:

```bash
npx expo export --platform web
npm run perf:check
```

Track:

- bundle size,
- large imports,
- slow screens,
- list rendering behavior,
- repeated background timers.

Latest local web bundle run (`npx expo export --platform web` then
`npm run perf:check`):

```text
Total web JS bundle: 5210.83 KB
Budget limit:        5632.00 KB
Status:              passed (421.17 KB headroom)
```

Per-chunk breakdown of the emitted web JS (`dist/_expo/static/js/web`):

| Chunk                     | Size       | Notes                                          |
| ------------------------- | ---------- | ---------------------------------------------- |
| `index-*.js` (entry)      | 5192.90 KB | App, auth, PowerSync, navigation, design system |
| `MoreScreen-*.js` (lazy)  | 12.21 KB   | Lazily loaded route chunk                       |
| `HomeScreen-*.js` (lazy)  | 5.68 KB    | Lazily loaded route chunk                       |
| `empty-module-*` / shims  | < 1 KB     | Build shims                                     |

The web bundle reflects the full application (auth, PowerSync, navigation, and
the `design-system-v2` library), plus six bundled i18n locales (`en`, `tr`,
`es`, `ar`, `fr`, `de`). The app uses a single icon family (`Feather`), so icons
are imported per-family via `@expo/vector-icons/Feather` instead of the
`@expo/vector-icons` barrel. This keeps the other 14 icon families' glyph maps
out of the JS bundle and ships **only the Feather font** (≈56 KB) instead of all
19 bundled icon fonts (≈3.8 MB). The JS budget was tightened from 6144 KB to
5632 KB to lock in the reduction and catch regressions.
