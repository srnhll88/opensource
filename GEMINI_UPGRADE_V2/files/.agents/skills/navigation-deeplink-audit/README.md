# Navigation & Deep Link Audit

This skill provides automated static scanning of your React Navigation setup and deep link mapping patterns to detect routing errors, auth gate bypass holes, and link mapping mismatches.

## Key Checks

- **Route Duplication (`NAV-DL-001`)**: Checks for duplicate screen route names declared in stack or tab navigators.
- **Auth Gate Bypass (`NAV-DL-002`)**: Detects sensitive/protected main screens exposed in the unauthenticated stack.
- **Deep-link Parity Mismatch (`NAV-DL-003`)**: Verifies deep link mapping rules in `DeepLinkService` correspond to existing screens.
- **Missing Fallback Route (`NAV-DL-004`)**: Warns if there is no fallback route or NotFound handler in navigators or linking config.

## Usage

Run the auditor via Node CLI:

```bash
node .agents/skills/navigation-deeplink-audit/scripts/run_navigation_deeplink_audit.js --output=.tmp/nav-deeplink/report.json
```

## Companions

- `references/skill-contract.json`
- `references/operating-playbook.md`

## CLI Options and Suppressions

This skill supports the following CLI options:
- `--root`: Specify the root folder of the project to audit.
- `--changed-files`: CSV list of changed files for patch-scoped audits.
- `--changed-files-file`: Path to a file containing a list of changed files.
- `--suppressions`: Path to a JSON file containing governed suppressions ledger.
- `--strict-suppressions`: Set to true to enforce strict suppressions matching.

Companions:
- Machine-readable contract: [skill-contract.json](references/skill-contract.json)
- Human operating playbook: [operating-playbook.md](references/operating-playbook.md)
