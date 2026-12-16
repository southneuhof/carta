---
name: carta-api
description: Build or review Carta API routes, scopes, entities, permissions, and transactions.
---

# API conventions

Carta API uses Hono, Sprindle, and Drizzle. Use the [wire protocol](../../../docs/architecture/carta-wire-protocol.md) for HTTP contracts, the [Sprindle catalog](../../../packages/sprindle/CATALOG.md) for exports, and the [Sprindle reference](../../../packages/sprindle/docs/reference.md) for options and request lifecycle.

## Routes and operations

- Place public routes with an explicit product need directly under `src/routes/`. The root scope resolves optional identity; routes under `src/routes/(authenticated)/` require a signed-in session.
- Use `+scope.ts` for inherited entity, access, and hooks, and export HTTP handlers from `+server.ts`. Check URLs, scope inheritance, and callers after moving route files.
- Keep each module's `pgTable`, `pgEnum`, Zod schemas, and `defineEntity` together in `src/routes/**/schema.ts` (discovered by Drizzle Kit). Import foreign-key tables from their owning modules.
- Reuse a related entity's `schemas.select` for Drizzle relations; define a separate response schema for derived nested objects.
- Prefer declarative scope `read` and `list({ query: { enumFilters, ... } })` over custom persistence. When calling `listQuery(fields)` for a custom list, pass a flat object of Zod schemas (e.g. `listQuery({ status: statusSchema.optional() })`); declare sortable columns via scope `read.sort` or `sort: z.enum([...]).optional()`. Use `detail({ run })` for joins or child records, and `create`, `update`, or `deleteRoute` for standard writes.
- Use `defineRoute({ input, query, params, response, meta: { permission }, action })` for custom contracts (`action`, not `run`), passing a Zod schema or `{ status, schema, contentType }` to `response`. Every route factory must satisfy `oxlint` `carta(route-authorization)`: spread `...requirePermission('perm:code')` from `identity.ts` on authenticated routes, or pass `authorize: []` on public routes.
- In custom `run` handlers, apply `state.where` to reads, writes, and list totals, and apply `state.values` after client input. Batch list enrichment because scope `enrich` runs per record.

## Writes, locks, and storage

- Keep transactions inside the owning route; extract shared write helpers only when multiple production callers need them.
- Lock rows with `FOR UPDATE` for mutable state transitions and balance or capacity writes, including liveness and scope in the predicate. Use `pg_advisory_xact_lock` for hierarchy writes and return HTTP 409 via `new HttpError(409, 'CODE', { message })` (serializes as `{ error, message }`) for stale or conflicting state.
- `src/app.ts` applies `dataWrite: auditStamp` to canonical `create` and `update` routes. Supply audit fields explicitly on custom writes and preserve audit nullability and foreign keys.
- Review generated SQL against existing rows, verify the target database, preserve applied migrations, and stop writes on schema or history mismatch. Seed with stable keys so repeat runs are idempotent.
- Resolve selection identity, membership, and current labels on the server, verifying access independently of picker filters.
- Use `storedAssetSchema`, `uploadKey`, `storedAsset`, and `projectImage` from `src/storage/assets.ts` with `src/storage/s3.ts`. Keep signed URLs out of stored identity; database rollback does not undo storage writes.
- Validate uploaded or imported bytes at the server boundary (`nosniff`, content checks, failure cleanup). See [$carta-forms](../carta-forms/SKILL.md#files) for client file inputs.
