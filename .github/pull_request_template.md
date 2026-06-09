<!--
  Pull Request — Expo Local-First Starter Kit
  ─────────────────────────────────────────────────────────────────────────────
  Thank you for contributing! Please fill out this template to help reviewers
  understand your changes. Delete sections that don't apply.
-->

## 📋 Description

<!--
Summarize what this PR does and why.
Link any related issues: Fixes #123, Closes #456, Related to #789
-->

**Fixes** # <!-- Issue number -->

## 🔄 Type of Change

<!-- Check all that apply -->

- [ ] 🐛 **Bug fix** — non-breaking change that fixes an issue
- [ ] ✨ **New feature** — non-breaking change that adds functionality
- [ ] 💥 **Breaking change** — fix or feature that changes existing behaviour
- [ ] 🎨 **Design system** — new component, token, or design update
- [ ] 🗄️ **Database** — schema change, migration, or sync rule update
- [ ] 🌍 **i18n** — translation update or new locale
- [ ] 📖 **Documentation** — docs only (no code change)
- [ ] 🧹 **Refactor** — code improvement with no behaviour change
- [ ] ⚡ **Performance** — improves performance
- [ ] 🧪 **Tests** — adds or improves test coverage
- [ ] 🔧 **CI / Config** — build system or CI workflow change

## 🧪 Testing Done

<!-- Describe how you tested your changes. -->

- [ ] Ran `npm run typecheck` — no TypeScript errors
- [ ] Ran `npm run lint` — no lint warnings or errors
- [ ] Ran `npm run typecheck` — no TypeScript errors
- [ ] Ran `npm test` — all tests pass
- [ ] Ran relevant `.agents/skills` audit(s) for changed surfaces
- [ ] Manually tested on **iOS** (device / simulator): **\*\*\*\***\_**\*\*\*\***
- [ ] Manually tested on **Android** (device / emulator): **\*\*\*\***\_**\*\*\*\***
- [ ] Tested offline behaviour (if sync-related)
- [ ] Tested in both **light** and **dark** mode (if UI-related)
- [ ] Tested with **accessibility** tools (VoiceOver / TalkBack) (if UI-related)

## 📸 Screenshots / Recording

<!-- For UI changes, include before/after screenshots or a screen recording. -->

| Before              | After               |
| ------------------- | ------------------- |
| <!-- screenshot --> | <!-- screenshot --> |

## 📝 Checklist

<!-- All boxes must be checked before this PR can be merged. -->

### Code Quality

- [ ] My code follows the existing code style of this project
- [ ] I have run `npm run lint` and there are **zero** warnings
- [ ] I have run `npx tsc --noEmit` and there are **zero** type errors
- [ ] I have not introduced `any` types without justification
- [ ] I have not added unnecessary `// eslint-disable` comments

### Testing

- [ ] I have added tests for any new functionality
- [ ] All existing tests still pass (`npm test`)
- [ ] Test coverage has not decreased

### Documentation

- [ ] I have updated relevant documentation (README, docs/, component JSDoc)
- [ ] For new components: I have added JSDoc with `@example` blocks
- [ ] For new database tables: I have documented the schema and RLS policies
- [ ] For new translations: I have added keys to **all** supported languages (`en`, `tr`, `es`, `ar`) and checked RTL where relevant

### Database / Sync (if applicable)

- [ ] New tables have **Row-Level Security (RLS) policies**
- [ ] New migration files follow the naming convention and are idempotent
- [ ] PowerSync sync rules are updated if new tables need to sync
- [ ] I have tested the migration against a clean database

### Breaking Changes (if applicable)

- [ ] I have documented all breaking changes in the PR description
- [ ] I have updated `CHANGELOG.md` with a breaking change entry
- [ ] I have considered the migration path for existing users

## 🔍 Additional Notes for Reviewers

<!--
Anything specific you want reviewers to focus on?
Known limitations? Trade-offs made? Areas where you're uncertain?
-->
