# testing-quality-audit review checklist

This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.

## Error-level follow-up

- [TEST-ASSERT-001] Test file contains test blocks but no assertions.
  - Expected fix: Add observable assertions or remove empty test scaffolding.
- [TEST-ASYNC-001] Async test appears without observable async handling.
  - Expected fix: Await async work or assert with waitFor/findBy/resolves/rejects.

## Warning review

- [TEST-ASSERT-002] expect(...) without a matcher chain detected.
  - Expected fix: Attach a concrete matcher so the assertion is meaningful.
- [TEST-ASYNC-002] Promise-based test appears without return/await.
  - Expected fix: Return the promise or await it so the test observes failure correctly.
- [TEST-COVERAGE-001] No matching test name signal found for ${path.basename(serviceFile)}.
  - Expected fix: Add focused tests for changed services/hooks or document why the file is low risk.
- [TEST-COVERAGE-002] Feature ${featureName} has no focused __tests__/features/${featureName} directory.
  - Expected fix: Add regression coverage for the feature under __tests__/features/<feature>.
- [TEST-MOCK-001] jest.spyOn detected without visible restore cleanup.
  - Expected fix: Restore spies in afterEach or call mockRestore directly.
- [TEST-SIZE-001] Oversized test file detected (${lineCount} lines).
  - Expected fix: Split large test files into smaller focused suites to improve maintainability.
- [TEST-TIMER-001] Fake timers enabled without visible useRealTimers cleanup.
  - Expected fix: Call jest.useRealTimers() in cleanup.

