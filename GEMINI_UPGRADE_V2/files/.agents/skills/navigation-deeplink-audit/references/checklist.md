# navigation-deeplink-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [NAV-DL-001] Duplicate screen route name detected across navigators.
  - Expected fix: Rename the routes to be unique across navigation stacks to prevent runtime routing conflicts.
- [NAV-DL-002] Potential auth-gate bypass: sensitive main screen registered in unauthenticated stack.
  - Expected fix: Ensure screens requiring authentication are only registered within the MainNavigator stack.
- [NAV-DL-003] Deep-link target screen mismatch: DeepLinkService routes do not exist in MainNavigator.
  - Expected fix: Align DeepLinkService feature route targets with the actual screen names registered in MainNavigator.

## Warning review

- [NAV-DL-004] Missing fallback or NotFound handler in navigators or linking config.
  - Expected fix: Configure a NotFound/fallback screen or default action to prevent unhandled routing exceptions.

