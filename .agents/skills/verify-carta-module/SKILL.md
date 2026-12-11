---
name: verify-carta-module
description: Exclude low-value application tests and verify selected business outcomes and critical failures.
---

# Module verification

## Exclude module tests

Before planning, writing, or reviewing module tests, exclude the purposes below.
Custom code, cheap setup, missing coverage, and old design checklists do not
exempt them.

| Excluded purpose | Examples |
|---|---|
| Basic validation and schema inventories | Required text, trimming, bounds, enum acceptance, date syntax, field presence, nullable parsing |
| Pass-through transport | URL or method selection, exact forwarded objects, request counts |
| Payload housekeeping | Hidden-field omission, display-property removal, parsed-value copying, empty text to null |
| Standard assets | Upload metadata, retained IDs, unchanged-file omission, image fallbacks |
| Standard forms | Required-field errors, draft retention, disabled controls, repeated-click prevention |
| Standard request lifecycle | Retry, cancellation, stale responses, refresh, cache invalidation, ordinary navigation |
| Standard presentation | Labels, colors, formatting, component selection, DOM arrangement, generic narrow screens |
| Trivial constants or aliases | Enum declarations, permission constants, forwarding aliases |

Classify by purpose. Business security, ownership, calculations, and workflow
decisions remain eligible. Preserve production requirements and explicitly
requested acceptance cases. These exclusions apply to application modules;
shared framework tests remain with their owners.

## Select proof

Select main business outcomes and critical failures. Trust unchanged Sprindle,
Loom, and shared adapter behavior. Reuse existing proof before adding tests.

| Changed behavior | Default proof |
|---|---|
| Standard CRUD, views, inputs, resource declarations | Lint, type checks, and configuration review |
| HTTP contract or operation permission change | Build OpenAPI 3.1, sync the web client, and check the changed route or permission |
| Custom page layout or interaction | Render the affected states when source and types cannot establish the outcome |
| Selected business rules, persistence, permissions, side effects | API tests against the real route or operation with its database |
| Consequential business calculation or decision | Focused API unit test when cheapest |
| Business queries or data scope | Server test with distinguishing records |
| Business journey requiring browser interaction | Focused browser proof when lower boundaries cannot establish it |
| External integration outcome | Current provider evidence or authorized bounded live check; mocks alone are insufficient |

Each added case or layer needs a distinct selected risk. Use representative
failures and include setup cost in the choice. Skip low-risk cases needing a
new harness or extensive mocks. For shared access policies, check the module's
binding and reuse policy tests. Zero new tests is valid.

Record selected risks and checks in existing delivery notes, without field
inventories or separate justification files. Choose checks without new approval.

## Execute

Read [runtime instructions](references/runtime.md) for live checks and the
[feature index](features/README.md) when a selected check needs a recipe.
Recipes do not add acceptance obligations. Update one only when changed paths
need reusable instructions.

During edits, run `pnpm verify:module --scope web` for web changes or
`pnpm verify:module --scope api` for API changes from the repository root.
Add `--fast` to omit the full web unit suite. Read all failed step summaries
and correct the failures together. Run `pnpm verify:module` once at the end.
Use `--api-test <path>` or `--web-test <path>` for selected tests. Use
`--skip-api-test` or `--skip-web-unit` when the selected proof excludes that
suite. Read the summary and the failed step logs in
`.local/verification/verify-module/`.

If the disposable test database schema is out of sync, run
`pnpm --filter @southneuhof/api db:refresh:test`. This command checks the test
target, drops its tables, applies migrations, and seeds the database.

For selected browser checks, run `pnpm verify:ui --config <path.json>`. Use
route `click` entries for visible states and review the generated
`contact-sheet.png` when at least two captures pass. Run the module and UI
checks serially. After a correction, repeat the affected checks.

API tests own all database state transitions and business rules. Use
`--script` in the same `verify:ui` run only for custom client state that
`vue-tsc`, API tests, and declarative clicks cannot prove. Keep the script to
20 to 30 lines. Examples include live client calculations and manual multi-pane
mutation and refresh. See
[runtime instructions](references/runtime.md#browser-proof-only-when-selected).

Use [$test-audit](../test-audit/SKILL.md) for new or changed tests.
Follow [UI review](../web-ui-surfaces/references/verification.md) when this
skill selects rendered proof.
Use production entry points. Keep browser setup on existing public form APIs,
without test-only setters or endpoints.

## Evidence and completion

Record the selected action and result. Check persisted effects with a fresh
read. Mock only external systems at existing boundaries. Types, mocks, and API
checks do not establish rendering, live server authorization, or persistence
outside the boundary they exercise.

Review the diff and evidence once against requirements and selected risks.
Remove excluded assertions and unused scaffolding within scope; keep business
assertions in mixed tests. Do not recreate excluded cases at another layer.
Inspect corrections locally. Accept when required checks and selected proof
pass and blocking defects are resolved. Stop expanding work after acceptance.
Missing prerequisites block only dependent claims; keep their assertions intact.

Report checked boundaries, commands, results, evidence, and gaps. Store live
evidence under `.local/verification/<run>/` without secrets or session tokens.
Clean up owned processes and fixtures, not evidence.
