# Shared skill helpers

This directory contains internal helper modules used by the executable audit skills.

- `audit_toolkit.js`: shared CLI parsing, extra-flag normalization, file walking, changed-files filtering, single-feature inference, owner inference, sidecar-path normalization, report writing, and SARIF generation.
- `repo_context.js`: repo-aware discovery for design-system-v2 ownership, shared template exports, feature migration docs, UI audit policy files, UI baseline shape, and schema metadata.

These files are support code, not user-facing skill entry points.
