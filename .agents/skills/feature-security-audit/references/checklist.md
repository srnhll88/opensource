# Manual Security Checklist

## 1) Authorization and tenant isolation

- Verify every feature service read/write/delete is scoped by authenticated user identity.
- Verify write operations cannot set or override another user's `user_id`.
- Verify bulk updates/deletes preserve tenant scope.
- Verify soft-delete and restore paths also enforce tenant scope.

## 2) SQL safety

- Verify SQL statements never interpolate user input directly.
- Verify dynamic `ORDER BY`, `LIMIT`, column names, and direction are allowlisted.
- Verify query helpers are used for SQL-safe pagination/sorting.

## 3) Database policies

- Verify each feature-owned table has RLS enabled.
- Verify table policies cover SELECT/INSERT/UPDATE/DELETE correctly.
- Verify privileged functions avoid unsafe `SECURITY DEFINER` behavior.

## 4) Sync boundary

- Verify all user bucket queries filter by `bucket.user_id`.
- Verify global bucket usage is deliberate for public or system data only.
- Verify no `OR` pattern accidentally weakens user boundary.

## 5) Client secrets and storage

- Verify no service-role keys, private API keys, or long-lived secrets in client code.
- Verify tokens and credentials are stored in secure storage patterns.
- Verify error messages do not leak auth tokens, SQL internals, or PII.

## 6) Input and output safety

- Verify feature forms/services use schema validation (Zod or equivalent).
- Verify external URLs are validated before opening.
- Verify web content rendering is sanitized where applicable.
- Verify runtime networking uses HTTPS for production endpoints and does not disable TLS verification.
- Verify JWT handling performs signature verification and claim validation (not decode-only trust).
- Verify cryptography avoids weak primitives/modes (MD5/SHA1/ECB).

## 7) Test coverage

- Verify feature has at least one security regression or scope test.
- Verify relevant global security suites still pass after patches.

## 8) Route and screen contract

- Verify the feature registry entry points to a real navigator screen.
- Verify summary queries in `featureRegistry` preserve tenant scope and do not bypass ownership columns.
- Verify deep-link or notification entry points cannot open privileged screens without normal auth checks.

## 9) Edge functions and storage

- Verify feature-related Edge Functions authenticate requests before service-role actions.
- Verify storage buckets are private by default and signed URL TTLs are intentionally bounded.
- Verify wildcard CORS is not used for privileged function paths.

## 10) Global hardening findings

- Verify `scope=app` findings are triaged with the owning platform/app team instead of being ignored as “not feature code”.
- Verify Android backup settings and iOS ATS exceptions still match the feature’s actual data sensitivity.

## 11) Suppression governance

- Verify suppressions have a real owner, a concrete reason, and a near-term expiry.
- Verify expired suppressions are removed or explicitly renewed after revalidation.
- Verify inline suppressions are narrowly scoped to the specific category being waived.

## 12) Rare-case hardening checks

- Verify SQL placeholder counts (`?`) match bound parameter arrays for complex/multiline queries.
- Verify SQL literals in single/double quotes are scanned (not only template literals).
- Verify dynamic query builders (`query += ...`, `join(...)`) cannot append untrusted fragments.
- Verify migration policies do not use permissive `USING (true)` / `WITH CHECK (true)` for tenant tables.
- Verify feature-related `SECURITY DEFINER` functions are strictly justified and hardened.
- Verify user-bucket sync rules with `OR` branches cannot bypass `bucket.user_id` constraints.
- Verify CI scans include dependency vulnerabilities and git-history secret leakage checks.
- Verify mobile release settings disable cleartext transport and avoid insecure deep links.
