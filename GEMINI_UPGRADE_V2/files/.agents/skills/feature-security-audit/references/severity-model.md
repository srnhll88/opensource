# Severity Model

## Critical

- Cross-user data access or modification without proper tenant boundary.
- Service-role key or equivalent privileged secret exposed in client/feature code.
- Remote code execution primitives reachable from user-controlled input.
- SQL injection in write path or auth-sensitive read path.

## High

- Feature table queries missing `user_id`/tenant scope in mutable operations.
- User-data sync query without `bucket.user_id` equivalent scope.
- Feature migration table without RLS enablement.
- Sensitive auth/session data stored unsafely.
- Granting write permissions to `anon` where not explicitly intended.
- TLS verification bypass (`rejectUnauthorized: false`), weak crypto primitives, or unsafe HTML rendering.
- Supabase query chains that mutate/read tenant tables without explicit scope.
- Android release cleartext traffic, insecure deep links, or overly exposed exported components.

## Medium

- Sensitive logging in production paths.
- Dynamic SQL with weak allowlisting and unclear safety.
- Read queries on user data lacking explicit scope (potential leak risk).
- Missing policy definition where table appears user-owned.
- Unsafe URL scheme handling without sanitizer.
- Dynamic URL opening without clear validation, decode-only JWT usage, or plain HTTP endpoints outside local-dev contexts.
- Policy hygiene gaps (missing explicit role scope / USING / WITH CHECK predicates).

## Low

- Missing feature-specific RLS test coverage.
- Security hardening gaps with low exploitability.
- Contract mismatches that can become security regressions.

## Confidence scale

- `high`: deterministic parser/pattern with clear exploit path.
- `medium`: likely issue, manual verification required.
- `low`: heuristic signal, confirm before patching.

## Scope interpretation

- `feature`: runtime code or config owned directly by the feature.
- `cross-cutting`: registry, navigation, schema, migration, sync, or edge-function contracts that affect more than one file or layer.
- `app`: Android/iOS/app-wide hardening settings surfaced during the feature pass.
- `governance`: suppression or audit configuration issues that weaken trust in the report itself.
