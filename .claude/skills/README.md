# Claude Code Skills (generated mirror)

This folder is a **generated** Claude Code mirror of the canonical repo-aware suite at `.agents/skills/`.

Each `SKILL.md` here is a thin, spec-compliant Claude Code wrapper (YAML frontmatter + usage) that points back to the canonical skill. All scanner logic, rule catalogs, and playbooks live in `.agents/skills/` so the two surfaces cannot drift.

## Regenerate

```bash
node .agents/skills/_tools/build-claude-skills.mjs --root .
```

## Skills

| Skill | Kind | Canonical source |
| --- | --- | --- |
| `accessibility-audit` | scanner | `.agents/skills/accessibility-audit` |
| `audit-triage-orchestrator` | orchestrator | `.agents/skills/audit-triage-orchestrator` |
| `bundle-and-asset-audit` | scanner | `.agents/skills/bundle-and-asset-audit` |
| `data-integrity-audit` | scanner | `.agents/skills/data-integrity-audit` |
| `dependency-health-audit` | scanner | `.agents/skills/dependency-health-audit` |
| `design-system-compat-auditor` | scanner | `.agents/skills/design-system-compat-auditor` |
| `expo-config-audit` | scanner | `.agents/skills/expo-config-audit` |
| `feature-deep-audit` | feature-scanner | `.agents/skills/feature-deep-audit` |
| `feature-security-audit` | feature-scanner | `.agents/skills/feature-security-audit` |
| `feature-ship-readiness` | readiness-gate | `.agents/skills/feature-ship-readiness` |
| `i18n-audit` | scanner | `.agents/skills/i18n-audit` |
| `maestro-skill` | reference | `.agents/skills/maestro-skill` |
| `migration-safety-audit` | scanner | `.agents/skills/migration-safety-audit` |
| `navigation-deeplink-audit` | scanner | `.agents/skills/navigation-deeplink-audit` |
| `observability-coverage-audit` | scanner | `.agents/skills/observability-coverage-audit` |
| `offline-sync-audit` | scanner | `.agents/skills/offline-sync-audit` |
| `performance-audit` | scanner | `.agents/skills/performance-audit` |
| `push-notification-audit` | scanner | `.agents/skills/push-notification-audit` |
| `screen-system-migrator` | screen-summary | `.agents/skills/screen-system-migrator` |
| `secrets-and-env-audit` | scanner | `.agents/skills/secrets-and-env-audit` |
| `supabase-powersync-data-layer` | reference | `.agents/skills/supabase-powersync-data-layer` |
| `testing-quality-audit` | scanner | `.agents/skills/testing-quality-audit` |
