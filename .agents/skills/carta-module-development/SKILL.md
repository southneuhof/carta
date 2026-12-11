---
name: carta-module-development
description: Implement, extend, or review a Carta application module from an approved design (plans/*/design.md) or task request across API, database migrations, seed data, and web UI.
---

# Carta module delivery

## Start

Follow the user's choice of direct or delegated work. Use this workflow instead
of Improve or a separate delegation playbook unless the user selects one.
Delegation is optional.

Read the current diff, saved work, and the module's design record. Follow the
design skill's [task classification](../carta-module-design/SKILL.md#classify-the-task)
and [source rules](../carta-module-design/SKILL.md#discover). Reuse completed
discovery and valid approval. End surveys with findings, plans with the plan,
and reviews with findings rather than implementation.

## Implement

Select and run checks through [$verify-carta-module](../verify-carta-module/SKILL.md).
Use the optional [plan format](references/planning.md) when execution or resume
needs a file.

Before writing code in any layer, open its owning skill:

| Change | Owning skill |
|---|---|
| API, data, permissions, transactions | [$api-conventions](../api-conventions/SKILL.md) |
| Pages, resources, views, custom workspaces, navigation | [$web-ui-surfaces](../web-ui-surfaces/SKILL.md) and [DESIGN.md](../../../DESIGN.md) |
| Forms, lookups, inline tables, and file inputs | [$build-resource-form](../build-resource-form/SKILL.md) |

For cross-layer work, build the API's OpenAPI 3.1 contract before syncing the
web client. Check operation permissions and schemas at the
[wire boundary](../../../docs/architecture/carta-wire-protocol.md).

Group any non-standard UI requirements in task notes with the unsupported reason.

If a design record exists, mark implementation `In progress`.
Complete migrations, seed data, access, navigation, and preview setup. Apply
new migrations to the development database (a migrated test database alone is
insufficient). Return material contract changes to design; resolve routine
choices locally.

## Finish

Complete the checks selected through
[$verify-carta-module](../verify-carta-module/SKILL.md). Mark an existing
design `Current` when delivery and its selected proof are complete. Report
delivered behavior, setup status, checks, and remaining gaps.
