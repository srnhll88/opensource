# i18n-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [I18N-ALERT-001] Hardcoded alert copy detected.
  - Expected fix: Translate alert title and body through the i18n layer.
- [I18N-KEY-001] Translation key ${key} was not found in base locale namespace ${namespace}.
  - Expected fix: Add the key to the base locale or correct the namespace/key usage.
- [I18N-LOCALE-001] Locale ${locale} is missing namespace ${namespace}.json.
  - Expected fix: Add the missing namespace file for the locale.
- [I18N-TEXT-001] Hardcoded visible text detected inside <Text>.
  - Expected fix: Move user-facing copy into the locale catalog and render it through t(...).

## Warning review

- [I18N-FMT-001] Raw locale formatting helper detected outside the shared localization layer.
  - Expected fix: Use shared localization formatters so formatting policy stays consistent.
- [I18N-HOOK-001] useTranslation appears imported but translation calls were not found.
  - Expected fix: Remove unused translation hook imports or switch user-facing copy to t(...).
- [I18N-KEY-002] Translation call falls back to inline copy.
  - Expected fix: Move fallback copy into locale files and keep translation calls keyed.
- [I18N-KEY-003] Dynamic translation key usage reduces static validation coverage.
  - Expected fix: Prefer explicit namespace keys or maintain an audited dynamic key map.
- [I18N-LOCALE-002] Locale ${locale} is missing ${missingKeys.length} key(s) in ${namespace}.json.
  - Expected fix: Backfill locale keys so user-visible copy stays consistent across locales.
- [I18N-PROP-001] Hardcoded ${propName} prop detected.
  - Expected fix: Use translated copy for user-facing props and keep placeholders in locale files.
- [I18N-PSEUDO-001] Pseudo locale was not found.
  - Expected fix: Consider adding a pseudo locale for layout and truncation validation.

