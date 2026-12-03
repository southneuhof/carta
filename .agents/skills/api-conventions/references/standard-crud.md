# Application integration

## Schemas

Keep tables, schemas, and entities in their module folder. Import foreign-key
tables from their owners. `+scope.ts` registers the entity; `src/domains.ts`
registers domain parts.

The [users schema](../../../../apps/api/src/routes/%28authenticated%29/users/schema.ts)
and [entity](../../../../apps/api/src/routes/%28authenticated%29/users/users.entity.ts)
show table-derived and operation schemas. `userCreateSchema` accepts table inserts;
`createUserSchema` accepts custom user-create input. Web imports follow the
[API schema boundary](../../../../docs/architecture/web-application-architecture.md#api-schema-boundary).

In `schemas.select`, use the related entity's `schemas.select` for a declared
Drizzle relation and put nested objects outside table columns and relations in
a separate response DTO.

Limit `createEntity({ schemas: { create, update } })` to table columns and
declared Drizzle relations, and put nested child arrays or custom fields in a
separate operation schema with a custom `create` or `update` `run` callback.

Reuse `optionalText` for nullable text. Preserve each table's audit nullability
and foreign keys when adapting examples.

## Operations

Check the [Sprindle catalog](../../../../packages/sprindle/CATALOG.md) before
writing custom query, locking, or route boilerplate. Prefer `createEntity({ read })`
and `list({ query })` over hand-rolled SQL filtering, use `detail({ run })`
instead of raw `defineRoute` when a detail read needs joins or child records,
and use `lockRow` from `@southneuhof/sprindle/source` for transactional
`FOR UPDATE` locks with liveness and state checks.

Use [Sprindle operations](../../../../packages/sprindle/docs/reference.md#file-routes)
for parsing, status, and responses. Parse once at the boundary: do not re-parse
`state.input` inside `create` or `update` `run` callbacks when the entity schema
already parsed it, and do not re-parse output records in both a data reader and
a pass-through `scope.enrich`. Keep single-owner operations in their route;
extract shared code for real consumers.

Custom `run` owns persistence: apply `state.where` to reads and writes,
`state.values` after client values, and return required relations. An access
read does not authorize an unscoped write.

`create-app.ts` installs `dataWrite: auditStamp()` for canonical create/update.
Other writes supply audit values. A `defineRoute` handler must parse input and
convert public output; OpenAPI metadata does not parse requests.

## Migrations

Define and export each table or enum once in its owning `*.table.ts` file under
`src/routes`, where Drizzle Kit scans for migration schema exports.

Review SQL against the data change and existing rows. Check the target before
writes. Preserve applied migrations; stop affected writes on schema/history
mismatch. Seed with stable keys and preserve unrelated records on repeat runs.

`softDeleteRoute` has no scope option; scoped soft-delete needs an equivalent
atomic predicate in application code.
