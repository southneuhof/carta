---
title: "Tables, schemas, and entities"
description: "Review how your agent maps a business rule to a PostgreSQL table, a request schema, and a Sprindle entity."
---

A product code must be unique even when two editors save at the same time. Both forms can report that the code is available. A database constraint can still prevent the second write.

Sprindle connects API operations to the records your application owns. The Carta starter uses Drizzle for table definitions, PostgreSQL for storage, and Zod for request and response schemas.

## Ask for a data review

After you approve [the Products design](/docs/products/), ask the agent to explain how it will store the records.

```text
Use $carta-module-development to review plans/products/design.md.
Show how the table, schemas, and entity enforce each rule.
What prevents two editors from saving A-100 and a-100?
Which fields can an editor change? Which does the server set?
Report any decisions the design leaves open. Do not edit files.
```

For case-insensitive codes, one option is a unique index on `lower(sku)`. A unique index on the original text alone permits different letter cases under ordinary case-sensitive comparison. Ask the agent how it will handle existing duplicates before it applies the migration.

## Read an entity in the starter

Open `apps/api/src/routes/(authenticated)/roles/`. This example uses the starter's replaceable access model.

| File | What to check |
| --- | --- |
| `roles.table.ts` | The database generates an initial value for `active`. The table requires a unique `roleCode`. |
| `schema.ts` | Create requires `roleCode` and `name`. Update accepts a subset of writable fields. Select describes the record the API can return. |
| `roles.entity.ts` | The entity binds those schemas to the Drizzle table. |
| `+scope.ts` | Child routes inherit the entity. |

The declaration in `roles.entity.ts` imports `defineEntity` from `@southneuhof/sprindle/entity`.

```ts
export const role = defineEntity('roles', {
	table: roles,
	schemas: {
		create: roleCreateSchema,
		update: roleUpdateSchema,
		select: roleSelectSchema,
	},
})
```

A client can read `createdAt` but cannot set it through the create schema. For standard create and update operations, the starter supplies audit values through `auditStamp()` in `apps/api/src/create-app.ts`. A custom write must preserve those server values.

## Inspect the migration

Drizzle Kit reads `apps/api/src/routes/**/*.table.ts` and writes migrations under `apps/api/drizzle/`. Ask the agent to show the SQL and check existing rows before it changes a database.

For a separate SQL review, the agent can generate the migration first.

```sh
pnpm --filter @southneuhof/api db:generate --name products
```

Check the targets in `apps/api/.env` and `apps/api/.env.test`. The next command applies pending migrations and runs seeds on **both** the development and test databases. Use isolated targets.

```sh
pnpm module:sync --db
```

If the change needs no separate SQL review, `pnpm module:sync --generate products` combines generation and application. Use one approach per migration. Both update the [API contract and web types](/docs/sprindle/openapi/).

## Check the rule

Ask the agent to submit both product codes against an isolated database. The API should accept one write, reject the duplicate, and leave one record. Check the persisted value with a fresh read. If the design requires an error beside the SKU field, check the [error response](/docs/sprindle/routes/#return-an-actionable-error) too.
