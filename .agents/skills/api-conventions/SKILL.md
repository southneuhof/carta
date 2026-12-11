---
name: api-conventions
description: Build or review Carta API routes, scopes, entities, permissions, and transactions.
---

# API conventions

Use the [wire protocol](../../../docs/architecture/carta-wire-protocol.md)
for HTTP, the [Sprindle catalog](../../../packages/sprindle/CATALOG.md) for
exports, and [Sprindle reference](../../../packages/sprindle/docs/reference.md)
for options and lifecycle. Carta uses Hono, Sprindle, and Drizzle.

## Routes and operations

- Put public routes with an explicit product need under `src/routes/`. The root scope resolves identity. Routes under `src/routes/(authenticated)/` require a session.
- Use `+scope.ts` for inherited entity, access, and hooks. Export `GET`, `POST`, `PATCH`, `PUT`, or `DELETE` from `+server.ts`. Tooling generates the registry. Check URLs, inheritance, and callers after a move.
- Place tables, schemas, and entities with their module. Import foreign keys from their owners. Register each entity-owning module with its domain.
- Use `defineEntity` with table-derived `create`, `update`, and `select` schemas. Set the entity in its scope. Reuse a related entity's `schemas.select` for a Drizzle relation. Use a separate response schema for derived nested objects. Reuse `optionalText` for nullable text.
- Select only needed operations. Use declarative scope `read` and `list({ query: { enumFilters, ... } })` options before writing custom persistence. Use `detail({ run })` for joins or child records, and `create`, `update`, or `deleteRoute` for writes.
- Use `defineRoute({ input, query, params, response, meta: { permission } })` for a distinct contract. Set the public `response` schema. Let Sprindle parse input once. Return only authorized public fields.
- In custom `run`, apply `state.where` to actual reads, writes, and list counts. Apply `state.values` after client values. Return required relations. Batch list display enrichment because scope enrichment runs per record.

## Writes and storage

- Keep transactions with the route. Extract shared operations when multiple production callers need them. Enforce constraints in the database and set ownership and audit fields from server identity.
- Use `FOR UPDATE` for mutable state transitions and balance or capacity writes. Include liveness and scope in the predicate. Use `pg_advisory_xact_lock` for hierarchy writes. Check state and permissions inside the lock. Return HTTP 409 with `HttpError` for stale or invalid state.
- `create-app.ts` applies `dataWrite: auditStamp()` to canonical create/update. Supply audit values for other writes and preserve audit nullability and foreign keys. `softDeleteRoute` has no scope option. Use an atomic scoped soft-delete predicate.
- Export each `pgTable` and `pgEnum` once in an owning `*.table.ts` under `src/routes` for Drizzle Kit. Review generated SQL against existing rows and check the target. Preserve applied migrations and stop affected writes on schema/history mismatch. Seed with stable keys and preserve unrelated rows on repeat runs.

## Public values

- Use `selectionValues(exactItemSchema)` from `src/schema.ts` for exact selection objects and `selectionQuery` for JSON query values. Resolve identity, membership, and current labels on the server. Check actual access and product scope independently of picker filters.
- Use `storedAssetSchema`, `storedAssetInput`, `uploadKey`, and `src/storage/assets.ts` conversions. Use `z.input` for wire values and `z.output` for persistence. Keep signed URLs out of stored identity. The product owns retention and object deletion policy.
- Use `src/storage/s3.ts` for object operations. For multipart uploads use `readMultipart`, `withUploadedObjects`, and `streamStoredObject` from `src/storage/uploads.ts` for byte checks, cleanup after failed writes, and `nosniff`. Database rollback leaves storage writes intact.
- Accept local import files as explicit operation payloads such as JSON text or multipart bytes. Validate at the server boundary. See [forms](../build-resource-form/SKILL.md#files) for client values.

## Permissions and checks

- Define codes in `src/authorization/catalog.ts`. Enforce `requirePermission(...)` from `src/identity.ts` and set matching `meta.permission` for `x-permission`. Keep route, resource, navigation, and seed aligned.
- Run `pnpm --filter @southneuhof/api contract:build` before web sync.
- Update `src/__tests__/route-contract.spec.ts` when routes change. Use `src/testing/session.ts`. Check the test target guard and `.env.test.example` before storage checks.
- Run `pnpm --filter @southneuhof/api build` before full API tests because
  `production-bundle.spec.ts` checks `dist/application.mjs`. Use real database
  proof for constraints and transactions. Apply [$verify-carta-module](../verify-carta-module/SKILL.md).
