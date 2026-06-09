<div align="center">

# 🚀 Expo Local-First Starter Kit

### The production-grade React Native & Expo template for offline-first mobile apps.

_PowerSync real-time sync · Supabase PostgreSQL · local SQLite · LiquidGlass Design System v2 · 6 locales with RTL · WCAG 2.2 AA · 22 AI-agent audit skills_

---

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Expo SDK](https://img.shields.io/badge/Expo-SDK%2052-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![PowerSync](https://img.shields.io/badge/PowerSync-Sync%20Engine-FF6B35?style=for-the-badge)](https://www.powersync.com/)
[![React Native](https://img.shields.io/badge/React%20Native-0.76-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://reactnative.dev/)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-brightgreen.svg?style=for-the-badge)](CONTRIBUTING.md)

</div>

---

## Why This Template?

Building offline-first mobile apps is hard. You need to handle local persistence, bidirectional sync, conflict resolution, schema migrations, push notifications, authentication, accessibility, localization, and a design system — all while keeping everything testable and maintainable.

This starter kit solves all of that **out of the box**. Clone it, configure your Supabase project, and start building features — the entire data pipeline, UI system, and DevOps infrastructure is already wired.

### What makes it different

| Capability                    |            This Starter             | Ignite (Infinite Red) | Obytes Template  | PowerSync Chat Demo |
| :---------------------------- | :---------------------------------: | :-------------------: | :--------------: | :-----------------: |
| **Offline-First Sync**        |            ✅ PowerSync             |          ❌           |        ❌        |         ✅          |
| **Full Supabase Integration** |   ✅ Auth + RLS + Edge Functions    |          ❌           |    ⚠️ Partial    |         ❌          |
| **Design System**             | ✅ LiquidGlass v2 (100+ components) |       ⚠️ Basic        | ⚠️ Tailwind-only |         ❌          |
| **Multilingual + RTL**        |   ✅ EN / TR / ES / AR / FR / DE    |          ✅           |        ✅        |         ❌          |
| **Test Suite**                |            ✅ 190+ tests            |          ✅           |        ✅        |         ❌          |
| **AI-Agent Audit Suite**      |            ✅ 22 skills             |          ❌           |        ❌        |         ❌          |
| **Push Notification System**  |       ✅ Queue + preferences        |          ❌           |        ❌        |         ❌          |
| **Dev Scaffold CLI**          |        ✅ Feature generator         |          ✅           |        ❌        |         ❌          |
| **In-App DevTools**           |  ✅ SQLite console + sync monitor   |          ❌           |        ❌        |         ❌          |

---

## Architecture

This kit follows the **local-first** approach. The app reads and writes a local SQLite database on-device, giving **0ms-latency UI responses** even offline. PowerSync handles bidirectional background sync with Supabase/PostgreSQL.

### Data flow

```mermaid
flowchart TD
    UI["React Native / Expo UI<br/>(LiquidGlass Design System v2)"]
    SQLite["Local SQLite database<br/>(0ms reads & writes, works offline)"]
    PS["PowerSync sync layer<br/>(conflict resolution, retry queue, delta)"]
    SB["Supabase Cloud<br/>PostgreSQL · Auth · RLS · Edge Functions · Storage"]

    UI -- "useQuery() / execute()" --> SQLite
    SQLite -- "bidirectional WebSocket" --> PS
    PS -- "Postgres logical replication" --> SB
    SB -. "stream changes down" .-> PS
    PS -. "hydrate local DB" .-> SQLite
```

The UI **never** talks to Supabase directly for feature data — every read and write goes through local SQLite, and PowerSync replicates in the background. The network is an enhancement, never a prerequisite for core behavior.

### Authentication flow

```mermaid
sequenceDiagram
    participant U as User
    participant App as App (AuthNavigator)
    participant SB as Supabase Auth
    participant DB as Postgres (trigger + RLS)

    U->>App: Enter email / password
    App->>SB: signInWithPassword()
    SB-->>App: session + JWT
    App->>App: persist token in expo-secure-store
    SB->>DB: trigger upserts user_profiles row
    App-->>U: MainNavigator (authenticated)
```

### Notification pipeline

```mermaid
flowchart LR
    Trigger["Trigger<br/>(task due / system event)"] --> Queue["Local queue<br/>(buffer · rate limit · quiet hours)"]
    Queue --> Edge["Supabase Edge Function<br/>(batch send)"]
    Edge --> Expo["Expo Push API"]
    Expo --> Device["Device notification"]
    Device --> Action["Action buttons<br/>(complete · snooze · view)"]
```

### Offline-first sync flow

```mermaid
flowchart TD
    A["User action<br/>(add / edit / complete task)"] --> B["Write to local SQLite<br/>(client-generated UUID)"]
    B --> C["UI updates instantly<br/>(0ms, optimistic)"]
    B --> D{"Online?"}
    D -- "No" --> E["Change stays in<br/>PowerSync upload queue"]
    E -->|"connection restored"| F
    D -- "Yes" --> F["PowerSync uploads change"]
    F --> G["Supabase / Postgres<br/>(RLS enforced)"]
    G --> H["Replicate to other devices"]
    H --> I["Their local SQLite hydrates"]
    I --> J["Their UI updates reactively"]
```

> Rendered PNG versions of every diagram live in [`docs/diagrams/`](docs/diagrams/) for use in slides, issues, and applications.

---

## Features

### Core Data Layer

- **Bidirectional offline sync** — PowerSync manages local SQLite ↔ Supabase/Postgres replication with automatic conflict resolution, background retry queues, and delta-based syncing.
- **SQL safety rails** — All dynamic SQL identifiers are validated via `validateColumnName` or allowlists. Values are always bound as parameters.
- **Schema migration system** — Additive PostgreSQL migrations with backward compatibility for offline clients. Sync rules stay aligned automatically.
- **Feature flags** — Typed `useFlag(key)` hook backed by Zustand + MMKV for offline-first remote config.

### Authentication & Security

- **Supabase Auth** — Email/password, magic link, and user profile sync via PostgreSQL triggers.
- **Row-Level Security** — Enforced on all tables; users can only access their own data.
- **Secure storage** — `expo-secure-store` for token/credential persistence using hardware keystores.
- **RLS test suite** — Automated tests with two simulated authenticated clients confirming data isolation.

### Design System (LiquidGlass v2)

- **100+ themed components** across primitives, advanced, navigation, charts, and screen shells.
- **35 design token modules** — colors, typography, space, radii, shadows, motion, density, haptics, gradients, contrast matrix, and more.
- **WCAG 2.2 AA** — Verified color contrast ≥ 4.5:1, semantic screen-reader roles, and ≥ 44×44 touch targets.
- **Light / Dark / System themes** with runtime switching.

### Notifications Engine

- **Queue-based system** — Local buffering, rate limiting, smart scheduling, and snooze support.
- **Push token registry** — Expo Push API integration with batch sending via Supabase Edge Functions.
- **Action buttons** — Interactive notification categories (mark complete, snooze, view details).
- **Preference management** — Per-user notification settings with daily/weekly digest support.
- **Geofencing** — Location-based notification triggers.

### Localization & RTL

- **6 locales**: English (`en`), Turkish (`tr`), Spanish (`es`), Arabic (`ar`), French (`fr`), German (`de`).
- **Namespaced JSON catalogs** under `localization/translations/`.
- **RTL layout mirroring** for Arabic with CI parity checks.
- **i18n CI gate**: `npm run i18n:check` verifies all keys exist across all locales.

### Developer Experience

- **Feature scaffold CLI** — `node scripts/create-feature.js` generates translation templates, migration SQL, and boilerplate.
- **In-app DevTools** — Real-time sync monitor, interactive SQLite console, and mock data seeder (dev mode only).
- **Interactive setup wizard** — `node scripts/setup.js` configures `.env`, installs deps, and validates prerequisites.
- **Schema docs generator** — `npm run db:generate-docs` auto-generates database documentation.

### AI-Agent Audit Suite (22 Skills)

This repo ships a **deterministic static analysis suite** under `.agents/skills/` — 17 executable scanners plus orchestration, a release-readiness gate, and reference guides that any AI coding agent (Claude Code, Codex, Cursor, Gemini, Copilot) can run or wire into CI:

| Category               | Skills                                                                          |
| :--------------------- | :------------------------------------------------------------------------------ |
| **Security**           | `feature-security-audit`, `secrets-and-env-audit`                               |
| **Data & sync**        | `data-integrity-audit`, `migration-safety-audit`, `offline-sync-audit`          |
| **UI/UX**              | `accessibility-audit`, `design-system-compat-auditor`, `i18n-audit`             |
| **Performance**        | `performance-audit`, `bundle-and-asset-audit`                                   |
| **Quality**            | `testing-quality-audit`, `observability-coverage-audit`                         |
| **Platform/DevOps**    | `dependency-health-audit`, `expo-config-audit`                                  |
| **Feature & nav**      | `feature-deep-audit`, `push-notification-audit`, `navigation-deeplink-audit`    |
| **Orchestration/gate** | `audit-triage-orchestrator`, `feature-ship-readiness`, `screen-system-migrator` |
| **Reference guides**   | `maestro-skill`, `supabase-powersync-data-layer`                                |

Each executable scanner emits **JSON + Markdown + SARIF** reports. See [`.agents/skills/AGENTS.md`](.agents/skills/AGENTS.md) for the full contract.

### CI/CD Pipeline

- **GitHub Actions** — Lint, typecheck, test, i18n check, CodeQL, dependency review, security scanning, E2E (Maestro), automated releases (release-please).
- **8 workflow files** covering the full quality and release lifecycle.
- **Dependabot** configured for automated dependency updates.

---

## Quick Start

### Prerequisites

- **Node.js** v18+
- **Docker** (for local Supabase)
- **Supabase CLI**: `npm install -g supabase`

### 1. Clone & Install

```bash
git clone https://github.com/srnhll88/opensource.git
cd opensource
npm install
```

Or use the interactive setup wizard:

```bash
node scripts/setup.js
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your Supabase and PowerSync credentials
```

### 3. Start Local Backend

```bash
supabase start          # Start local PostgreSQL + Auth via Docker
supabase db reset       # Apply migrations and seed data
```

### 4. Run the App

```bash
npm start               # Start Expo dev server
# Press 'a' for Android, 'i' for iOS, 'w' for web
```

> **Note:** Before deploying, replace the placeholder values in `app.json` (`bundleIdentifier`, `package`, `owner`, `projectId`) and `.env` with your real credentials.

---

## Project Structure

```
├── .agents/skills/          # 22 AI-agent audit skills (17 scanners + gates + guides)
├── .github/                 # CI/CD workflows, PR/issue templates, Dependabot
├── .maestro/                # Maestro E2E test flows
├── __tests__/               # Jest unit & integration tests (190+)
├── assets/                  # App icons, splash screens
├── auth/                    # Authentication screens, services, stores, navigation
├── config/                  # Supabase & app global configuration
├── database/                # PowerSync schema, SQLite connectors, migrations, sync rules
├── design-system-v2/        # LiquidGlass UI: 100+ components, 35 token modules, themes
├── docs/                    # Architecture, sync, performance, accessibility, cookbook guides
├── eslint-rules/            # Custom ESLint rules (no barrel imports, translation syntax)
├── features/tasks/          # Canonical feature implementation (reference for new features)
├── localization/            # i18next catalogs: en, tr, es, ar, fr, de (with RTL)
├── notifications/           # Push/local notification engine, queue, preferences, templates
├── observability/           # Sentry integration (opt-in)
├── scripts/                 # Setup wizard, DB reset, feature scaffolder, teardown
├── shared/                  # Structured logger, constants, utilities
├── supabase/                # Migrations, RLS policies, edge functions, local config
├── AGENTS.md                # Cross-agent operating standard
├── CLAUDE.md                # Claude Code implementation rules
├── CONTRIBUTING.md          # Contribution guidelines
├── ROADMAP.md               # Project milestones and good-first-issues
├── SECURITY.md              # Security policy and vulnerability disclosure
└── SUPPORT.md               # Getting help
```

---

## Scaffolding New Features

Add a new synced feature (e.g., "Bookmarks") in four steps:

```bash
# 1. Generate boilerplate (translations, migration SQL)
node scripts/create-feature.js

# 2. Apply migration to local Postgres
node scripts/reset-db.js

# 3. Register PowerSync schema in database/schema.ts
# 4. Add sync rules in database/sync-rules/sync-rules.yaml
```

See the [Developer Cookbook](docs/COOKBOOK.md) for a detailed walkthrough.

---

## Testing & Quality

```bash
npm test                 # Run 190+ Jest tests
npm run test:coverage    # With coverage report
npm run lint             # ESLint (includes custom rules)
npm run typecheck        # TypeScript strict mode
npm run format:check     # Prettier verification
npm run i18n:check       # Translation parity across all locales
npm run verify:docs      # Validate docs match codebase
npm run perf:check       # Performance budget check
```

### Running Audit Skills

```bash
# Auto-select relevant audits based on changed files
git diff --name-only > .tmp/changed-files.txt
node .agents/skills/audit-triage-orchestrator/scripts/run_audit_triage.js \
  --dirs=features/tasks --changed-files-file=.tmp/changed-files.txt

# Feature release gate
node .agents/skills/feature-ship-readiness/scripts/run_feature_ship_readiness.js \
  --feature=tasks --run-audits --run-sync-audit
```

---

## Documentation

| Guide                                                         | Description                                                            |
| :------------------------------------------------------------ | :--------------------------------------------------------------------- |
| [Environment Setup](docs/setup/environment.md)                | Plain-language local setup and required `.env` values                  |
| [Supabase Setup](docs/setup/supabase.md)                      | Local and hosted Supabase setup steps                                  |
| [PowerSync Setup](docs/setup/powersync.md)                    | Sync setup, sync rules, and local-first data path                      |
| [Build a Feature](docs/guides/new-feature.md)                 | Step-by-step guide for adding a new synced feature                     |
| [Migrate from Firebase](docs/guides/migrate-from-firebase.md) | Move a Firebase / AsyncStorage app to the local-first PowerSync setup  |
| [Comparison](docs/guides/comparison.md)                       | How this starter differs from Ignite, Obytes, Expo starters, and demos |
| [Production Checklist](docs/guides/production-checklist.md)   | App Store / Play Store readiness checklist                             |
| [Performance Baseline](docs/performance-baseline.md)          | Starting quality and coverage baseline                                 |
| [E2E Testing](docs/guides/e2e-testing.md)                     | Maestro flow overview and golden-path guidance                         |
| [Architecture](docs/ARCHITECTURE.md)                          | System design, data flow, and component boundaries                     |
| [Sync & Conflicts](docs/SYNC_AND_CONFLICTS.md)                | PowerSync replication, conflict resolution strategies                  |
| [Performance](docs/PERFORMANCE.md)                            | Budgets, virtualization, and optimization guidelines                   |
| [Feature Flags](docs/FEATURE_FLAGS.md)                        | Typed offline-first remote config layer                                |
| [Accessibility](docs/ACCESSIBILITY.md)                        | WCAG 2.2 AA compliance, audit gates, best practices                    |
| [Design System](docs/DESIGN_SYSTEM.md)                        | LiquidGlass v2 component catalog and token reference                   |
| [Database](docs/DATABASE.md)                                  | Schema documentation and ER diagrams                                   |
| [Notifications](docs/NOTIFICATIONS.md)                        | Notification engine configuration guide                                |
| [Cookbook](docs/COOKBOOK.md)                                  | Step-by-step recipes for extending the template                        |
| [Observability](docs/OBSERVABILITY.md)                        | Sentry telemetry, GDPR compliance, PII redaction                       |
| [Security Checklist](docs/SECURITY_CHECKLIST.md)              | Security hardening checklist                                           |
| [Threat Model](docs/THREAT_MODEL.md)                          | Threat model and attack surface analysis                               |
| [Good First Issues](docs/guides/good-first-issues.md)         | Ready-to-copy starter issues for new contributors                      |
| [Draft Release Notes](docs/guides/release-notes-v1.md)        | v1.0.0 release notes draft                                             |

---

## Roadmap

See [ROADMAP.md](ROADMAP.md) for milestones and planned features.

### Good First Issues

We maintain curated starter issues for new contributors:

See [docs/guides/good-first-issues.md](docs/guides/good-first-issues.md) for copy-ready issue
drafts.

---

## Contributing

Contributions are welcome! Please read the [Contributing Guidelines](CONTRIBUTING.md) before submitting a PR.

We follow [Conventional Commits](https://www.conventionalcommits.org/) and enforce them via `commitlint`.

---

## Security

See [SECURITY.md](SECURITY.md) for our security policy and responsible disclosure process.

---

## License

This project is licensed under the [MIT License](LICENSE).

---

<div align="center">

**Built with** ❤️ **using [Expo](https://expo.dev), [PowerSync](https://www.powersync.com), and [Supabase](https://supabase.com)**

If this template helped you ship faster, consider giving it a ⭐

</div>
