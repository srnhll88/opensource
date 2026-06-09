# Validation Summary

This replacement suite is expected to pass the following contracts on the target repo snapshot:

- suite smoke validation on a real repo root
- truthful rule-catalog sync
- fixture-based regression contracts
- documentation truthfulness contracts
- command-catalog coverage contracts
- skill-contract and repo-hotspot contracts
- inline contracts for root override, feature inference, output normalization, and stateful CLI parsing

## Canonical validation commands

```bash
node .agents/skills/tests/sync_rule_catalogs.js --root . --check
node .agents/skills/tests/run_fixture_contracts.js --root . --report .tmp/fixture-contracts.json
node .agents/skills/tests/run_doc_contracts.js --root . --report .tmp/doc-contracts.json
node .agents/skills/tests/validate_command_catalog.js --root .
node .agents/skills/tests/validate_skill_contracts.js --root .
node .agents/skills/tests/validate_repo_hotspots.js --root .
node .agents/skills/tests/validate_skill_suite.js --root .
```

The validator may accept `exit=2` from scanners and readiness flows when blocker findings are the correct result. The suite only fails when execution breaks, contracts drift, or documented behavior no longer matches the implementation.


## Snapshot results embedded in this bundle

- fixture contracts: 8/8 PASS
- doc contracts: 13/13 PASS
- command catalog: PASS (13 skills, 4 workflows)
- skill contracts: PASS (13/13 skills)
- repo hotspots: PASS (13/13 skills)
- full suite validator: PASS (46/46 checks)
