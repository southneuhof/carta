# Application integration

## Schemas

Keep tables, schemas, and entities in their module folder. Import foreign-key
tables from their owners. Set the entity in `+scope.ts`.

The [users schema](../../../../apps/api/src/routes/%28authenticated%29/users/schema.ts)
and [entity](../../../../apps/api/src/routes/%28authenticated%29/users/users.entity.ts)
show table-derived and operation schemas. `userCreateSchema` accepts table inserts;
`createUserSchema` accepts custom user-create input. Sprindle emits the public schemas in OpenAPI.
The web app derives its client schemas from that document.

In `schemas.select`, use the related entity's `schemas.select` for a declared
Drizzle relation and put nested objects outside table columns and relations in
a separate response DTO.

In `defineEntity`, set the `create` and `update` schemas for the values the
resource accepts. Use `run` for custom persistence and `defineRoute` when the
operation needs a separate input schema.

Reuse `optionalText` for nullable text. Preserve each table's audit nullability
and foreign keys when adapting examples.

## Operations

Check the [Sprindle catalog](../../../../packages/sprindle/CATALOG.md) for
scope `read` options and `list({ query })`. Use `detail({ run })` for a
detail read that needs joins or child records. When a transaction needs a
`FOR UPDATE` lock, include the required liveness and state predicates.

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
Other writes supply audit values. Set `input`, `query`, or `params` on
`defineRoute` to parse the request. Set `response` for the public response
schema. Use the standard envelopes in the
[wire protocol](../../../../docs/architecture/carta-wire-protocol.md).

## Migrations

Define and export each table or enum once in its owning `*.table.ts` file under
`src/routes`, where Drizzle Kit scans for migration schema exports.

Review SQL against the data change and existing rows. Check the target before
writes. Preserve applied migrations; stop affected writes on schema/history
mismatch. Seed with stable keys and preserve unrelated records on repeat runs.

`softDeleteRoute` has no scope option; scoped soft-delete needs an equivalent
atomic predicate in application code.
