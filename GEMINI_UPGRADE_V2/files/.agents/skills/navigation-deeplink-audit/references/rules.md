# navigation-deeplink-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: navigation-deeplink-audit
- Rule count: 4

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| NAV-DL-001 | error | navigation | no | Duplicate screen route name detected across navigators. |
| NAV-DL-002 | error | navigation | no | Potential auth-gate bypass: sensitive main screen registered in unauthenticated stack. |
| NAV-DL-003 | error | navigation | no | Deep-link target screen mismatch: DeepLinkService routes do not exist in MainNavigator. |
| NAV-DL-004 | warn | navigation | no | Missing fallback or NotFound handler in navigators or linking config. |

## Rule details

### NAV-DL-001

- Severity: error
- Category: navigation
- Supports fix plan: no
- Source: .agents/skills/navigation-deeplink-audit/scripts/run_navigation_deeplink_audit.js:21
- Summary: Duplicate screen route name detected across navigators.
- Remediation: Rename the routes to be unique across navigation stacks to prevent runtime routing conflicts.

### NAV-DL-002

- Severity: error
- Category: navigation
- Supports fix plan: no
- Source: .agents/skills/navigation-deeplink-audit/scripts/run_navigation_deeplink_audit.js:29
- Summary: Potential auth-gate bypass: sensitive main screen registered in unauthenticated stack.
- Remediation: Ensure screens requiring authentication are only registered within the MainNavigator stack.

### NAV-DL-003

- Severity: error
- Category: navigation
- Supports fix plan: no
- Source: .agents/skills/navigation-deeplink-audit/scripts/run_navigation_deeplink_audit.js:37
- Summary: Deep-link target screen mismatch: DeepLinkService routes do not exist in MainNavigator.
- Remediation: Align DeepLinkService feature route targets with the actual screen names registered in MainNavigator.

### NAV-DL-004

- Severity: warn
- Category: navigation
- Supports fix plan: no
- Source: .agents/skills/navigation-deeplink-audit/scripts/run_navigation_deeplink_audit.js:45
- Summary: Missing fallback or NotFound handler in navigators or linking config.
- Remediation: Configure a NotFound/fallback screen or default action to prevent unhandled routing exceptions.

