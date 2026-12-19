---
name: carta-api
description: Build or review Carta API routes, scopes, entities, permissions, and transactions.
---

# API conventions

Carta API uses Hono, Sprindle, and Drizzle. Use [wire protocol](../../../docs/architecture/carta-wire-protocol.md) for HTTP envelopes, [Sprindle catalog](../../../packages/sprindle/CATALOG.md) for exports and signatures, and [Sprindle reference](../../../packages/sprindle/docs/reference.md) for request lifecycle details.

## Routes and operations

| Factory | Use | Key options |
|---|---|---|
| `defineScope` (`+scope.ts`) | Shared entity, access, read policy, and hooks | `entity`, `adapter`, `read`, `authorize` |
| `list` | Paginated collection (`GET .../list`) | `query: { enumFilters, ... }` or `listQuery({ field: schema })` (`page`, `pageSize`, `search`, `sort`, `order`), `response: z.object({ data: z.array(itemSchema), meta: listMetaSchema, context?: ... })` for joined/computed fields, `run: ({ state }) => ({ data, total, context? })` (Sprindle builds `meta`) |
| `detail` | Single record (`GET .../detail/[id]`) | `response: z.object({ data: detailSchema })` when returning joined/child fields, `run: ({ state }) => record` (Sprindle wraps in `{ data }`) |
| `create` / `update` / `deleteRoute` | Standard mutations | Inherit scope entity `schemas.create` / `schemas.update` and `auditStamp` (no `input` option; use `defineRoute` for custom request body schemas). `response: z.object({ data: recordSchema })` when returning enriched fields; `run: ({ state }) => record` |
| `defineRoute` | Custom contracts, exports, state transitions | `input`, `query`, `params`, `response` (Zod schema or `{ status, schema, contentType }`), `meta: { permission }`, `action: ({ input, query, params, state }) => ...` (not `run`) |

- Every route factory must satisfy `oxlint` `carta(route-authorization)`: spread a `require*` guard imported from `apps/api/src/identity.ts` (`requirePermission`, `requireAnyPermission`, `requireLookup`, or any custom `require*` guard for expanded RBAC/ABAC), or pass `authorize: []` on public routes.
- Place public routes directly under `src/routes/`; routes under `src/routes/(authenticated)/` resolve `OrgIdentity` via `await identity()` automatically. Expand `OrgIdentity` in `apps/api/src/identity.ts` and attach custom policy metadata on `route.meta` when extending RBAC beyond flat org permissions.
- Keep each module's `pgTable`, `pgEnum`, Zod schemas, and `defineEntity` together in `src/routes/**/schema.ts` (discovered by Drizzle Kit). Import foreign-key tables from their owning modules.
- Reuse a related entity's `schemas.select` for direct columns; define a separate `response` schema whenever a `list` or `detail` route returns joined or computed fields (base select schemas strip extra properties).
- Declare OpenAPI-documented filters and sortable columns via scope `read.filters` (using `pgFilter` from `@southneuhof/sprindle/pg`) and `read.sort`, or `sort: z.enum([...]).optional()` in `listQuery(...)`. Reuse `readQuery(read)` with `compilePgList` and `paginatePg` across joined list and export routes.
- Use scope `enrich: { schema, batch }` for async DB lookups so list pages run one query instead of N+1. Scope hooks receive `route: { kind, meta, entity? }` and support `around` onion hooks.
- In resource `run` handlers (`list`, `detail`, `create`, `update`, `deleteRoute`), read parsed values from `state` (`state.query` with `pageSize`, `state.id`, `state.input`, `state.values`, `state.where` as `SQL[]`); in `defineRoute` `action` handlers, read `{ input, query, params, state }` directly. Spread `...state.where` into `and(...)` on reads, writes, and list totals, and apply `state.values` after client input.

## Writes, locks, and storage

- Use `...transactional()` or `runInTransaction(...)` from `apps/api/src/db.ts` for multi-statement writes; `getDb()` resolves to the active transaction automatically and `after` hooks run post-commit (safe for cache invalidation, emails, and storage deletion). Keep transactions inside the owning route; extract shared write helpers only when multiple production callers need them.
- Lock rows with `FOR UPDATE` for mutable state transitions and capacity/balance writes, including liveness and scope in the predicate. Use `pg_advisory_xact_lock` for hierarchy writes.
- Return HTTP 409 conflicts via `conflict(message)` or `new HttpError(409, 'CODE', { message, details, cause })` (serializes as `{ error, message?, details? }` while keeping `cause` in server logs). `src/app.ts` maps PostgreSQL `23505` (unique) and `23503`/`23001` (foreign key/restrict) violations to HTTP 409.
- `src/app.ts` applies `dataWrite: auditStamp` to canonical `create` and `update` routes. Supply audit fields explicitly on custom writes and preserve audit nullability and foreign keys.
- Review generated SQL against existing rows, verify the target database, preserve applied migrations, and stop writes on schema or history mismatch. Seed with stable keys so repeat runs are idempotent.
- Resolve selection identity, membership, and current labels on the server, verifying access independently of picker filters.
- Use `storedAssetSchema`, `uploadKey`, `storedAsset`, and `projectImage` from `src/storage/assets.ts` with `src/storage/s3.ts`, and bind uploaded keys to owning records inside the write transaction via `attachFile` and `registerFileOwnerAuthorizer` from `src/routes/(authenticated)/files/ownership.ts`. Keep signed URLs out of stored identity; database rollback does not undo storage writes.
- Validate uploaded or imported bytes at the server boundary (`nosniff`, content checks, failure cleanup). See [$carta-forms](../carta-forms/SKILL.md#renderers-relations-and-files) for client file inputs.
