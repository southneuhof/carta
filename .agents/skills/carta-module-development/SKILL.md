---
name: carta-module-development
description: Implement, extend, or review Carta modules across API, data, and web from an approved design or task request.
---

# Carta module delivery

Honor source restrictions and reuse completed discovery. Use
[$carta-module-design](../carta-module-design/SKILL.md#classify-the-task) for task
classification and material contract changes. End surveys, plans, and reviews
with the requested artifact or findings. Keep an execution plan beside the
design only when needed. Order tasks by dependency and record blockers.

1. Inspect the diff and any saved work. Mark an existing design `In progress`.
   Read each applicable skill once:
   - [$api-conventions](../api-conventions/SKILL.md) for API, data, and access.
   - [$web-ui-surfaces](../web-ui-surfaces/SKILL.md) and [DESIGN.md](../../../DESIGN.md) for web.
   - [$build-resource-form](../build-resource-form/SKILL.md) for forms.
   - [$verify-carta-module](../verify-carta-module/SKILL.md) to select proof.
2. Implement the API in order: `*.table.ts`, migrations, seed, permissions in
   `src/authorization/catalog.ts`, and routes. Run the API workspace scripts
   `db:generate`, `db:migrate`, `db:migrate:test`, `db:seed`, and `db:seed:test`
   when required on their configured targets. Apply new migrations to development.
   For contract changes, run `pnpm --filter @southneuhof/api contract:build`,
   then `pnpm --filter @southneuhof/framework-web api:sync`.
3. Add the web resource and routes. Register access in `src/framework/routeAccess.ts`
   and navigation in `src/manifest/navigation.ts`. Record unsupported UI needs
   and prepare the selected preview.
4. Verify during edits with `pnpm verify:module --scope api --fast` or
   `pnpm verify:module --scope web --fast`. Run `pnpm verify:module` once at the end.
5. Run `pnpm verify:ui` when selected. Mark the existing design `Current` after
   delivery and proof pass. Report delivered behavior, setup, checks, and gaps.
