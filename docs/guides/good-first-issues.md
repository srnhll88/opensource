# Good First Issue Backlog

These issue drafts are designed for first-time contributors. They are small,
clear, and useful for the project.

Copy each section into a GitHub issue and add the labels:

```text
good first issue
help wanted
```

## 1. Add README screenshots

**Goal:** add clear screenshots of the app shell, tasks screen, auth flow, and
design system examples.

**Why it helps:** new visitors understand the project faster.

**Done when:**

- screenshots are added under a docs asset folder,
- README displays them near the top,
- image file sizes are reasonable.

## 2. Add a French locale

**Goal:** add `fr` translations beside the existing `en`, `tr`, `es`, and `ar`
translations.

**Why it helps:** shows that the starter is friendly to global users.

**Done when:**

- French files exist,
- `npm run i18n:check` passes,
- no user-facing strings are missing.

## 3. Add a simple Notes example feature

**Goal:** add a small second feature that demonstrates the same pattern as tasks.

**Why it helps:** proves the starter is reusable and not only a task app.

**Done when:**

- users can create, list, edit, and delete notes,
- the feature follows the local-first data path,
- tests cover the basic flow.

## 4. Add a design-system component gallery

**Goal:** create a simple screen or docs page that previews common
`design-system-v2` components.

**Why it helps:** the design system becomes visible and easier to reuse.

**Done when:**

- cards, buttons, form fields, empty states, and loading states are shown,
- examples use theme tokens,
- screenshots are added to docs.

## 5. Add a Maestro golden-path test

**Goal:** add an end-to-end flow for the main app path.

**Why it helps:** contributors can verify that the app still works after changes.

**Suggested flow:**

1. open the app,
2. reach the tasks screen,
3. create a task,
4. mark it complete,
5. switch language.

## 6. Improve notification service tests

**Goal:** add tests for notification preference and token helper behavior.

**Why it helps:** notification systems are easy to break and hard to debug.

**Done when:**

- important validation helpers have tests,
- queue edge cases are covered,
- `npm test` passes.

## 7. Add a beginner setup video

**Goal:** record a short video showing clone, setup, and app start.

**Why it helps:** many users prefer a visual walkthrough over long docs.

**Done when:**

- video is 2-4 minutes,
- README links to it,
- it shows a successful local run.
