---
name: test-audit
description: Gate new or changed tests and audit existing tests for independent value, duplicate coverage, and test-only production code.
---

# Test value

## Authoring gate

Apply [module exclusions](../verify-carta-module/SKILL.md#exclude-module-tests)
first for application tests. Require each test to identify:

1. An observable rule or independent contract.
2. A plausible incorrect implementation that the assertion catches.
3. An existing proof gap and the cheapest reliable boundary.
4. A production entry point free of test-only hooks or wrappers.

Use a primary owner per contract. Add another layer only for a distinct risk.
Derive expectations independently. Run the real action with distinguishing
fixtures and read stored effects again. Mock only external systems at existing
boundaries. For rejection, satisfy other prerequisites and check unchanged
state. Use a valid control if an unrelated failure can explain rejection.

Reject tautologies, copied inventories, assertion-free probes, mock or fixture
outputs used as proof, implementation call shapes, duplicate coverage, and
casts to `any` or `never` solely to check input the types reject. Keep source
or byte assertions only for independent external contracts. A new regression
must fail for the intended reason before the fix and pass after it.

## Audit existing tests

Read the test, production owner, callers, overlap, history, and CI selection.
For a broad audit, pin the revision and record baseline results. Group by
production owner and choose retain, repair, consolidate, or delete. Identify
remaining proof before removing tests. Preserve uncertain cases and report
unrelated defects. Move distinct assertions before deleting duplicate tests or
unused test-only code. Check callers first.

Use coherent batches and run retained tests after each. For consequential or
doubtful proof, introduce one relevant temporary fault, require failure,
restore the exact source, and rerun. Keep source stable and shared DB runs
serial during tests. Run required final checks and `git diff --check`.
Report baseline failures, retained proof, removals, results, and gaps.
