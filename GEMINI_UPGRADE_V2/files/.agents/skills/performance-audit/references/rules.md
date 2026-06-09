# performance-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: performance-audit
- Rule count: 16

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| PERF-ASYNC-001 | error | async-io | no | await detected inside a loop; potential serialized IO hotspot. |
| PERF-ASYNC-003 | error | async-io | no | forEach(async ...) detected; unmanaged async fan-out can hide failures and add churn. |
| PERF-ASYNC-004 | error | async-io | no | Potentially unbounded Promise.all fan-out detected. |
| PERF-IMG-001 | warn | images | no | Remote image appears without explicit size hints. |
| PERF-IMPORT-001 | warn | imports | no | Heavy dependency import detected (${heavyImport}). |
| PERF-INLINE-001 | warn | render-path | no | Block-bodied inline callback detected in JSX. |
| PERF-INLINE-STYLE-001 | warn | render-path | no | Inline style object detected in JSX. |
| PERF-LIST-001 | error | lists | no | ScrollView appears to render a mapped collection without virtualization. |
| PERF-LIST-002 | error | lists | no | Virtualized list appears without keyExtractor. |
| PERF-LIST-003 | error | lists | no | Inline renderItem closure detected on a list component. |
| PERF-LIST-005 | error | lists | no | Index-based list key detected. |
| PERF-LOG-001 | warn | logging | no | console.log/debug/info detected in app code. |
| PERF-NAV-001 | info | ui-reactivity | no | Theme/reactivity hook detected; confirm it is memoized appropriately in large render trees. |
| PERF-STATE-001 | warn | state | no | Broad state selector detected. |
| PERF-STATE-002 | warn | state | no | setState appears inside an iterative context. |
| PERF-TIMER-001 | error | timers | no | Very high-frequency interval detected (${interval}ms). |

## Rule details

### PERF-ASYNC-001

- Severity: error
- Category: async-io
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:153
- Summary: await detected inside a loop; potential serialized IO hotspot.
- Remediation: Batch or parallelize IO where ordering is not required.

### PERF-ASYNC-003

- Severity: error
- Category: async-io
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:164
- Summary: forEach(async ...) detected; unmanaged async fan-out can hide failures and add churn.
- Remediation: Use for...of with await or Promise.all with explicit concurrency limits.

### PERF-ASYNC-004

- Severity: error
- Category: async-io
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:173
- Summary: Potentially unbounded Promise.all fan-out detected.
- Remediation: Limit concurrency for large collections or server-heavy workloads.

### PERF-IMG-001

- Severity: warn
- Category: images
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:196
- Summary: Remote image appears without explicit size hints.
- Remediation: Set explicit width/height or a sized wrapper for remote images.

### PERF-IMPORT-001

- Severity: warn
- Category: imports
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:207
- Summary: Heavy dependency import detected (${heavyImport}).
- Remediation: Confirm this dependency belongs in the render path or lazy-load it when possible.

### PERF-INLINE-001

- Severity: warn
- Category: render-path
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:141
- Summary: Block-bodied inline callback detected in JSX.
- Remediation: Memoize or hoist stable callbacks out of render.

### PERF-INLINE-STYLE-001

- Severity: warn
- Category: render-path
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:131
- Summary: Inline style object detected in JSX.
- Remediation: Move stable style objects to StyleSheet or memoized helpers.

### PERF-LIST-001

- Severity: error
- Category: lists
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:102
- Summary: ScrollView appears to render a mapped collection without virtualization.
- Remediation: Use a virtualized list component for larger collections.

### PERF-LIST-002

- Severity: error
- Category: lists
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:84
- Summary: Virtualized list appears without keyExtractor.
- Remediation: Provide a stable keyExtractor to avoid remount churn and list identity bugs.

### PERF-LIST-003

- Severity: error
- Category: lists
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:93
- Summary: Inline renderItem closure detected on a list component.
- Remediation: Memoize renderItem or move it out of the render path.

### PERF-LIST-005

- Severity: error
- Category: lists
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:111
- Summary: Index-based list key detected.
- Remediation: Use stable item identifiers for list keys.

### PERF-LOG-001

- Severity: warn
- Category: logging
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:74
- Summary: console.log/debug/info detected in app code.
- Remediation: Remove noisy console calls from performance-sensitive code paths.

### PERF-NAV-001

- Severity: info
- Category: ui-reactivity
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:217
- Summary: Theme/reactivity hook detected; confirm it is memoized appropriately in large render trees.
- Remediation: Ensure heavy subtrees are memoized or derived outside hot render paths.

### PERF-STATE-001

- Severity: warn
- Category: state
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:226
- Summary: Broad state selector detected.
- Remediation: Select only the state slices required for the component.

### PERF-STATE-002

- Severity: warn
- Category: state
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:238
- Summary: setState appears inside an iterative context.
- Remediation: Batch state updates or accumulate results before a single state write.

### PERF-TIMER-001

- Severity: error
- Category: timers
- Supports fix plan: no
- Source: .agents/skills/performance-audit/scripts/run_performance_audit.js:185
- Summary: Very high-frequency interval detected (${interval}ms).
- Remediation: Reduce timer frequency or replace it with event-driven updates.

