# secrets-and-env-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [SEC-ENV-001] Service role key or administrative secret references detected on client side.
  - Expected fix: Remove administrative service role keys from client-side code; use the anonymous key instead.
- [SEC-ENV-003] Hardcoded API key or private credentials pattern detected.
  - Expected fix: Move hardcoded credentials to environment variables and inject them securely.
- [SEC-ENV-004] Committed private environment file detected.
  - Expected fix: Ensure .env and other private files are added to .gitignore and removed from Git tracking.

## Warning review

- [SEC-ENV-002] Direct environment access using process.env without EXPO_PUBLIC_ prefix.
  - Expected fix: Use EXPO_PUBLIC_ prefix for environment variables accessed in React Native client-side code.

