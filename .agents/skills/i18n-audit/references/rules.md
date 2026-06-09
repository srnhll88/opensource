# i18n-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: i18n-audit
- Rule count: 11

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| I18N-ALERT-001 | error | hardcoded-alert | no | Hardcoded alert copy detected. |
| I18N-FMT-001 | warn | raw-locale-formatting | no | Raw locale formatting helper detected outside the shared localization layer. |
| I18N-HOOK-001 | warn | unused-i18n-hook | no | useTranslation appears imported but translation calls were not found. |
| I18N-KEY-001 | error | missing-key | no | Translation key ${key} was not found in base locale namespace ${namespace}. |
| I18N-KEY-002 | warn | fallback-copy | no | Translation call falls back to inline copy. |
| I18N-KEY-003 | warn | dynamic-key | no | Dynamic translation key usage reduces static validation coverage. |
| I18N-LOCALE-001 | error | locale-parity | no | Locale ${locale} is missing namespace ${namespace}.json. |
| I18N-LOCALE-002 | warn | locale-parity | no | Locale ${locale} is missing ${missingKeys.length} key(s) in ${namespace}.json. |
| I18N-PROP-001 | warn | hardcoded-prop | no | Hardcoded ${propName} prop detected. |
| I18N-PSEUDO-001 | warn | locale-governance | no | Pseudo locale was not found. |
| I18N-TEXT-001 | error | hardcoded-copy | no | Hardcoded visible text detected inside <Text>. |

## Rule details

### I18N-ALERT-001

- Severity: error
- Category: hardcoded-alert
- Supports fix plan: no
- Source: .agents/skills/i18n-audit/scripts/run_i18n_audit.js:213
- Summary: Hardcoded alert copy detected.
- Remediation: Translate alert title and body through the i18n layer.

### I18N-FMT-001

- Severity: warn
- Category: raw-locale-formatting
- Supports fix plan: no
- Source: .agents/skills/i18n-audit/scripts/run_i18n_audit.js:290
- Summary: Raw locale formatting helper detected outside the shared localization layer.
- Remediation: Use shared localization formatters so formatting policy stays consistent.

### I18N-HOOK-001

- Severity: warn
- Category: unused-i18n-hook
- Supports fix plan: no
- Source: .agents/skills/i18n-audit/scripts/run_i18n_audit.js:225
- Summary: useTranslation appears imported but translation calls were not found.
- Remediation: Remove unused translation hook imports or switch user-facing copy to t(...).

### I18N-KEY-001

- Severity: error
- Category: missing-key
- Supports fix plan: no
- Source: .agents/skills/i18n-audit/scripts/run_i18n_audit.js:238
- Summary: Translation key ${key} was not found in base locale namespace ${namespace}.
- Remediation: Add the key to the base locale or correct the namespace/key usage.

### I18N-KEY-002

- Severity: warn
- Category: fallback-copy
- Supports fix plan: no
- Source: .agents/skills/i18n-audit/scripts/run_i18n_audit.js:260
- Summary: Translation call falls back to inline copy.
- Remediation: Move fallback copy into locale files and keep translation calls keyed.

### I18N-KEY-003

- Severity: warn
- Category: dynamic-key
- Supports fix plan: no
- Source: .agents/skills/i18n-audit/scripts/run_i18n_audit.js:277
- Summary: Dynamic translation key usage reduces static validation coverage.
- Remediation: Prefer explicit namespace keys or maintain an audited dynamic key map.

### I18N-LOCALE-001

- Severity: error
- Category: locale-parity
- Supports fix plan: no
- Source: .agents/skills/i18n-audit/scripts/run_i18n_audit.js:330
- Summary: Locale ${locale} is missing namespace ${namespace}.json.
- Remediation: Add the missing namespace file for the locale.

### I18N-LOCALE-002

- Severity: warn
- Category: locale-parity
- Supports fix plan: no
- Source: .agents/skills/i18n-audit/scripts/run_i18n_audit.js:346
- Summary: Locale ${locale} is missing ${missingKeys.length} key(s) in ${namespace}.json.
- Remediation: Backfill locale keys so user-visible copy stays consistent across locales.

### I18N-PROP-001

- Severity: warn
- Category: hardcoded-prop
- Supports fix plan: no
- Source: .agents/skills/i18n-audit/scripts/run_i18n_audit.js:200
- Summary: Hardcoded ${propName} prop detected.
- Remediation: Use translated copy for user-facing props and keep placeholders in locale files.

### I18N-PSEUDO-001

- Severity: warn
- Category: locale-governance
- Supports fix plan: no
- Source: .agents/skills/i18n-audit/scripts/run_i18n_audit.js:362
- Summary: Pseudo locale was not found.
- Remediation: Consider adding a pseudo locale for layout and truncation validation.

### I18N-TEXT-001

- Severity: error
- Category: hardcoded-copy
- Supports fix plan: no
- Source: .agents/skills/i18n-audit/scripts/run_i18n_audit.js:178
- Summary: Hardcoded visible text detected inside <Text>.
- Remediation: Move user-facing copy into the locale catalog and render it through t(...).

