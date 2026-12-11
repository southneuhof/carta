---
name: api-conventions
description: Build or review Carta API routes, scopes, entities, permissions, and transactions.
---

# API conventions

Read the [Carta HTTP wire protocol](../../../docs/architecture/carta-wire-protocol.md)
when you change a path, schema, or permission. Use the
[Sprindle catalog](../../../packages/sprindle/CATALOG.md) for exported names.
Read [Sprindle reference](../../../packages/sprindle/docs/reference.md) for
options and route lifecycle.

Add queries, guards, locks, retries, or abstractions only for a required rule,
contract, or concrete defect. Reuse validation from Sprindle, schemas, shared
services, and database constraints. Keep existing patterns unless incorrect
or unsafe.

| Work | Carta guidance |
|---|---|
| Routes and inherited access | [File routing](references/file-routing.md) |
| Schemas, CRUD, custom persistence, migrations | [Application integration](references/standard-crud.md) |
| Public records, derived fields, files | [Public records](references/public-records.md) |

The root scope resolves identity; `(authenticated)` requires a session. Use
`requirePermission` from `src/identity.ts` where the design requires permission.
Public placement needs an explicit product requirement.

Define codes in `src/authorization/catalog.ts`. Set `meta.permission` on
protected operations so OpenAPI emits `x-permission`. Keep the route guard,
resource access, navigation, and seed consistent.

API tests migrate their target. Inspect the target guard and `.env.test.example`
before storage checks. Session helpers live in `src/testing/session.ts`. Update
`src/__tests__/route-contract.spec.ts` when adding or removing HTTP routes, and
run `pnpm --filter @southneuhof/api build` before full API tests because
`production-bundle.spec.ts` verifies `dist/application.mjs`.
