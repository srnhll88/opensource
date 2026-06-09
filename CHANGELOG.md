# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Fixed

- Boot the real `App.js` through the React Navigation entry point (`index.js`) so the app launches its actual screens instead of an empty Expo Router shell; removed the unused `expo-router` plugin/config.
- The bundle-size CI check now measures the real web JS output (all chunks) and enforces an honest budget instead of an empty placeholder bundle.
- Corrected broken database documentation script in `package.json` to use `npx tsx`.
- Verified and aligned README test assertions and custom ESLint rule counts with codebase.
- Documented app.json placeholders in the Quick Start section of README.
- Migrated over 570 raw `console.*` calls to namespaced child loggers across the application (`auth`, `database`, `design-system-v2`, `features`, `notifications`, `shared`, `config`, `localization`).

### Added

- Architecture diagrams (data flow, authentication, notification pipeline) in the README, drawn with Mermaid.
- `CITATION.cff` so the project can be cited with structured metadata.
- French (`fr`) and German (`de`) locales, bringing supported languages to six (`en`, `tr`, `es`, `ar`, `fr`, `de`).
- Migration guide `docs/guides/migrate-from-firebase.md` for moving from Firebase / AsyncStorage to a local-first PowerSync setup.
- Real measured web bundle breakdown in `docs/performance-baseline.md`.
- Created a self-checking verification script `scripts/verify-readme-commands.js` to ensure all README command blocks refer to existing npm scripts or files.
- Introduced `shared/logger.ts` for centralized structured namespaced logging with level gating, PII/secret redaction, and transport support.
- Added `__tests__/shared/logger.test.ts` to test logger namespaces, level filtering, context parsing, and recursive PII redaction.
- Configured ESLint to enforce the `no-console` rule as an error on all source files.
- Introduced `observability/sentry.ts` to boot Sentry (`@sentry/react-native`) dynamically when a DSN is present, wrapping the root App component and logger transport.
- Added `docs/OBSERVABILITY.md` documenting opt-in telemetry configuration, GDPR/CCPA compliance, and PII redaction features.

### Changed

- Import only the `Feather` icon family via its per-family subpath instead of the `@expo/vector-icons` barrel, removing ~3.8 MB of unused icon fonts from the web build (JS bundle 5609 KB → 5197 KB).
- Aligned the audit-skill count to the truthful **22** and removed five phantom skill names that had no executable scanner.
- Formatted the app, docs, and config with Prettier for consistent style across the codebase.
- Modified `ErrorBoundary.tsx` to forward caught React rendering exceptions to Sentry.
- Integrated Sentry breadcrumbs in `database/connector.ts` for credential fetch and sync transaction upload failures.
- Updated `app.json` configuration to load Sentry plugins and set target project configuration parameters.

### Removed

- Deferred the web-demo claim (README + docs) and removed the auto-publish workflow until PowerSync ships a web adapter; native screenshots/video are recommended instead.
- Removed the optional ads/game scaffold wiring from `App.js`, collapsing the provider tree to a single `NavigationContainer`.

---

## [1.0.0] - 2026-06-03

### Added

- **Core Stack**: React Native & Expo SDK 52, PowerSync local-first sync engine, and Supabase client database integration.
- **Design System v2**: Premium UI component library, 35 design token modules, and runtime theme resolver implementing custom LiquidGlass glassmorphism aesthetics.
- **Database Baseline**: Core tables (`user_profiles`, `push_tokens`, `notification_queue`, `user_notification_preferences`) with RLS policies, trigger rules, and initial migrations.
- **Unified Notifications**: Version 4.0 manager with local buffering, rate limiting, and sound profile configuration.
- **Interactive Scaffolding**: Setup CLI and custom feature scaffolding scripts for rapid developer onboarding.
- **Developer Documentation**: Complete guides for architecture, database, cookbook, and design system.
