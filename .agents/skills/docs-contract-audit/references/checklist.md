# docs-contract-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [DOC-CON-001] Documented npm script does not exist in package.json.
  - Expected fix: Fix the docs or add the script.
- [DOC-CON-003] Docs conflict with canonical local-first architecture rules.
  - Expected fix: Align docs with PowerSync/local SQLite as the app data path.

## Warning review

- [DOC-CON-002] Docs reference a repo path that does not exist.
  - Expected fix: Update the path or mark it explicitly absent.
- [DOC-CON-004] Important generated docs may need regeneration after schema or command changes.
  - Expected fix: Run docs generation/verification and update committed docs.

