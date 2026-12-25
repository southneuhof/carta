---
name: carta-api
description: Build or review Carta API routes, scopes, entities, permissions, and transactions.
---

# API conventions

Carta API uses Hono, Sprindle, and Drizzle. Use [wire protocol](../../../docs/architecture/carta-wire-protocol.md) for HTTP envelopes, [Sprindle catalog](../../../packages/sprindle/CATALOG.md) for exports and signatures, and [Sprindle reference](../../../packages/sprindle/docs/reference.md) for request lifecycle details.

## Routes and operations

Model every managed domain entity as its own Sprindle resource: its own `schema.ts` (containing `pgTable` with `...auditFields`, `pgEnum`, Zod schemas, and `defineEntity`), sibling `+scope.ts` (`defineScope`), and canonical CRUD route files (`list/+server.ts`, `detail/[id]/+server.ts`, `create/+server.ts`, `update/[id]/+server.ts`, `delete/[id]/+server.ts`) for whichever operations the entity supports. This applies to supporting catalogs, lookup tables, seeded configuration tables, read-only logs, and partial-CRUD entities regardless of row count. Do not bypass canonical CRUD routes by collapsing a managed entity into a custom `GET`/`PUT`/`POST` `defineRoute` endpoint; `oxlint` `carta(route-primitives)` rejects `defineRoute` on canonical CRUD paths, and `defineRoute` is for non-CRUD operations only (public endpoints, exports, state transitions, lookups, computed queries).

| Factory | Use | Key options |
|---|---|---|
| `defineScope` (`+scope.ts`) | Shared entity, access, read policy, and hooks | `entity`, `read: { searchColumns, filters, sort, defaultSort }`, `enrich: { schema, batch }` or `{ schema, run }`, `authorize` |
| `list` | Paginated collection (`GET .../list`) | Inherits scope `read` (`page`, `pageSize`, `search`, `sort`, `order`, `filters`). Add `query` for extra route-local filters, `response: z.object({ data: z.array(itemSchema), meta: listMetaSchema, context?: ... })` for joined/context responses, `run: ({ state }) => ({ data, total, context? })` (Sprindle builds `meta`) |
| `detail` | Single record (`GET .../detail/[id]`) | `response: z.object({ data: detailSchema })` for joined/child fields, `run: ({ state }) => record` (Sprindle wraps in `{ data }`) |
| `create` / `update` / `deleteRoute` | Standard mutations | Inherit scope `entity` schemas and `auditStamp`. Pass `input` on `create` or `update` when the request body includes extra fields (such as nested line items or file uploads) with a custom `run: ({ state }) => record`; pass `response: z.object({ data: recordSchema })` for enriched responses |
| `defineRoute` | Non-CRUD operations only (exports, state transitions, lookups, public endpoints) | `input`, `query`, `params`, `response` (Zod schema or `{ status, schema, contentType }`), `meta: { permission }`, `action: ({ input, query, params, state }) => ...` (not `run`) |

- Every route factory must satisfy `oxlint` `carta(route-authorization)`: spread a `require*` guard imported from `apps/api/src/identity.ts` (`requirePermission`, `requireAnyPermission`, `requireLookup`, or any custom `require*` guard for expanded RBAC/ABAC), or pass `authorize: []` on public routes.
- Place public routes directly under `src/routes/`; routes under `src/routes/(authenticated)/` resolve `OrgIdentity` via `await identity()` automatically. Expand `OrgIdentity` in `apps/api/src/identity.ts` and attach custom policy metadata on `route.meta` when extending RBAC beyond flat org permissions.
- Keep each module's `pgTable`, `pgEnum`, Zod schemas, and `defineEntity` together in its own `src/routes/**/<module>/schema.ts` (discovered by Drizzle Kit). Spread `...auditFields` from `users/schema.ts` into every authenticated table. Import foreign-key tables from their owning modules rather than combining unrelated modules into one `schema.ts`.
- Prefer scope `read` + `enrich` over custom `run` handlers: declare filters with `pgFilter` (`pgFilter.eq(col, schema)`, `pgFilter.gte(col, schema)`, `pgFilter.lte(col, schema)`, `pgFilter.in(col, schema)`, `pgFilter.custom(schema, (value) => sql)`) from `@southneuhof/sprindle/pg`, sortable columns in `read.sort`, and batch enrichment in `enrich: { schema, batch }` so list, detail, create, and update all share one OpenAPI schema with zero N+1 queries.
- When a `list` and custom export route share joined queries, export the scope's `read` config and reuse `readQuery(read)` with `compilePgList({ query, where }, { ...read, table })` (two arguments; pass `where: state.where` inside `list` `run`, or explicit predicates in `defineRoute`) and `paginatePg(getDb, async (db) => ({ data, total }))` (two arguments) instead of hand-writing pagination, search, or sort SQL.
- Define a separate `response` schema whenever a `list`, `detail`, `create`, or `update` route returns joined or computed fields not covered by scope `enrich.schema` (base `schemas.select` strips extra properties).
- Scope hooks receive `route: { kind, meta, entity? }` and support `around` onion hooks.
- In resource `run` handlers (`list`, `detail`, `create`, `update`, `deleteRoute`), read parsed values from `state` (`state.query` with `pageSize`, `state.id`, `state.input`, `state.values`, `state.where`); in `defineRoute` `action` handlers, read `{ input, query, params, state }` directly. Use `const { list, detail, create, update, deleteRoute, defineRoute } = forScope<Scope>()` (with `import type { Scope } from './$types'`) when a handler calls `await identity()` so `OrgIdentity` is typed automatically. Spread `...state.where` into `and(...)` on reads, writes, and list totals, and apply `state.values` after client input.

## Writes, locks, and storage

- Use `...transactional()` or `runInTransaction(...)` from `apps/api/src/db.ts` for multi-statement writes; `getDb()` resolves to the active transaction automatically and `after` hooks run post-commit (safe for cache invalidation, emails, and storage deletion). Keep transactions inside the owning route; extract shared write helpers only when multiple production callers need them.
- Lock rows with `FOR UPDATE` for mutable state transitions and capacity/balance writes, including liveness and scope in the predicate. Use `pg_advisory_xact_lock` for hierarchy writes.
- Return HTTP 409 conflicts via `conflict(message)` or `new HttpError(409, 'CODE', { message, details, cause })` (serializes as `{ error, message?, details? }` while keeping `cause` in server logs). `src/app.ts` maps PostgreSQL `23505` (unique) and `23503`/`23001` (foreign key/restrict) violations to HTTP 409.
- `src/app.ts` applies `dataWrite: auditStamp` to canonical `create` and `update` routes. Supply audit fields explicitly on custom writes and preserve audit nullability and foreign keys.
- Review generated SQL against existing rows, verify the target database, preserve applied migrations, and stop writes on schema or history mismatch. Seed with stable keys so repeat runs are idempotent.
- Resolve selection identity, membership, and current labels on the server, verifying access independently of picker filters.
- Use `storedAssetSchema`, `uploadKey`, `storedAsset`, and `projectImage` from `src/storage/assets.ts` with `src/storage/s3.ts`, and bind uploaded keys to owning records inside the write transaction via `attachFile` and `registerFileOwnerAuthorizer` from `src/routes/(authenticated)/files/ownership.ts`. Keep signed URLs out of stored identity; database rollback does not undo storage writes.
- Validate uploaded or imported bytes at the server boundary (`nosniff`, content checks, failure cleanup). See [$carta-forms](../carta-forms/SKILL.md#renderers-relations-and-files) for client file inputs.
