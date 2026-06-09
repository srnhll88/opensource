# performance-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [PERF-ASYNC-001] await detected inside a loop; potential serialized IO hotspot.
  - Expected fix: Batch or parallelize IO where ordering is not required.
- [PERF-ASYNC-003] forEach(async ...) detected; unmanaged async fan-out can hide failures and add churn.
  - Expected fix: Use for...of with await or Promise.all with explicit concurrency limits.
- [PERF-ASYNC-004] Potentially unbounded Promise.all fan-out detected.
  - Expected fix: Limit concurrency for large collections or server-heavy workloads.
- [PERF-LIST-001] ScrollView appears to render a mapped collection without virtualization.
  - Expected fix: Use a virtualized list component for larger collections.
- [PERF-LIST-002] Virtualized list appears without keyExtractor.
  - Expected fix: Provide a stable keyExtractor to avoid remount churn and list identity bugs.
- [PERF-LIST-003] Inline renderItem closure detected on a list component.
  - Expected fix: Memoize renderItem or move it out of the render path.
- [PERF-LIST-005] Index-based list key detected.
  - Expected fix: Use stable item identifiers for list keys.
- [PERF-TIMER-001] Very high-frequency interval detected (${interval}ms).
  - Expected fix: Reduce timer frequency or replace it with event-driven updates.

## Warning review

- [PERF-IMG-001] Remote image appears without explicit size hints.
  - Expected fix: Set explicit width/height or a sized wrapper for remote images.
- [PERF-IMPORT-001] Heavy dependency import detected (${heavyImport}).
  - Expected fix: Confirm this dependency belongs in the render path or lazy-load it when possible.
- [PERF-INLINE-001] Block-bodied inline callback detected in JSX.
  - Expected fix: Memoize or hoist stable callbacks out of render.
- [PERF-INLINE-STYLE-001] Inline style object detected in JSX.
  - Expected fix: Move stable style objects to StyleSheet or memoized helpers.
- [PERF-LOG-001] console.log/debug/info detected in app code.
  - Expected fix: Remove noisy console calls from performance-sensitive code paths.
- [PERF-STATE-001] Broad state selector detected.
  - Expected fix: Select only the state slices required for the component.
- [PERF-STATE-002] setState appears inside an iterative context.
  - Expected fix: Batch state updates or accumulate results before a single state write.

## Informational cleanup

- [PERF-NAV-001] Theme/reactivity hook detected; confirm it is memoized appropriately in large render trees.
  - Expected fix: Ensure heavy subtrees are memoized or derived outside hot render paths.

