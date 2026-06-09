# testing-quality-audit rule catalog

This file is generated from the executable script implementation. Do not hand-edit rule IDs here.

- Skill: testing-quality-audit
- Rule count: 9

| Rule | Severity | Category | Supports fix plan | Summary |
|---|---|---|---|---|
| TEST-ASSERT-001 | error | assertions | no | Test file contains test blocks but no assertions. |
| TEST-ASSERT-002 | warn | assertions | no | expect(...) without a matcher chain detected. |
| TEST-ASYNC-001 | error | async-tests | no | Async test appears without observable async handling. |
| TEST-ASYNC-002 | warn | async-tests | no | Promise-based test appears without return/await. |
| TEST-COVERAGE-001 | warn | coverage | no | No matching test name signal found for ${path.basename(serviceFile)}. |
| TEST-COVERAGE-002 | warn | coverage | no | Feature ${featureName} has no focused __tests__/features/${featureName} directory. |
| TEST-MOCK-001 | warn | mocks | no | jest.spyOn detected without visible restore cleanup. |
| TEST-SIZE-001 | warn | maintainability | no | Oversized test file detected (${lineCount} lines). |
| TEST-TIMER-001 | warn | timers | no | Fake timers enabled without visible useRealTimers cleanup. |

## Rule details

### TEST-ASSERT-001

- Severity: error
- Category: assertions
- Supports fix plan: no
- Source: .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js:206
- Summary: Test file contains test blocks but no assertions.
- Remediation: Add observable assertions or remove empty test scaffolding.

### TEST-ASSERT-002

- Severity: warn
- Category: assertions
- Supports fix plan: no
- Source: .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js:222
- Summary: expect(...) without a matcher chain detected.
- Remediation: Attach a concrete matcher so the assertion is meaningful.

### TEST-ASYNC-001

- Severity: error
- Category: async-tests
- Supports fix plan: no
- Source: .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js:237
- Summary: Async test appears without observable async handling.
- Remediation: Await async work or assert with waitFor/findBy/resolves/rejects.

### TEST-ASYNC-002

- Severity: warn
- Category: async-tests
- Supports fix plan: no
- Source: .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js:252
- Summary: Promise-based test appears without return/await.
- Remediation: Return the promise or await it so the test observes failure correctly.

### TEST-COVERAGE-001

- Severity: warn
- Category: coverage
- Supports fix plan: no
- Source: .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js:327
- Summary: No matching test name signal found for ${path.basename(serviceFile)}.
- Remediation: Add focused tests for changed services/hooks or document why the file is low risk.

### TEST-COVERAGE-002

- Severity: warn
- Category: coverage
- Supports fix plan: no
- Source: .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js:310
- Summary: Feature ${featureName} has no focused __tests__/features/${featureName} directory.
- Remediation: Add regression coverage for the feature under __tests__/features/<feature>.

### TEST-MOCK-001

- Severity: warn
- Category: mocks
- Supports fix plan: no
- Source: .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js:263
- Summary: jest.spyOn detected without visible restore cleanup.
- Remediation: Restore spies in afterEach or call mockRestore directly.

### TEST-SIZE-001

- Severity: warn
- Category: maintainability
- Supports fix plan: no
- Source: .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js:284
- Summary: Oversized test file detected (${lineCount} lines).
- Remediation: Split large test files into smaller focused suites to improve maintainability.

### TEST-TIMER-001

- Severity: warn
- Category: timers
- Supports fix plan: no
- Source: .agents/skills/testing-quality-audit/scripts/run_testing_quality_audit.js:273
- Summary: Fake timers enabled without visible useRealTimers cleanup.
- Remediation: Call jest.useRealTimers() in cleanup.

