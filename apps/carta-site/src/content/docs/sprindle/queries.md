---
title: "Search, filters, and pagination"
description: "Check how a Sprindle collection combines a search term, a filter, a sort key, and record access."
---

A user searches a list and sees one row. Does the total mean one matching record or one row on the current page? In Carta, `meta.total` counts **all accessible matches before pagination**.

## Inspect a list query

Ask the agent to trace this request against the starter's Users module.

```text
Use $carta-module-development to review GET /users/list.
Trace search, statusCode, and sort through the scope and route.
Which columns does search use? How does the API calculate total?
Check the query parameters against OpenAPI. Make no edits.
```

Under `apps/api/src/routes/(authenticated)/users/`, the scope in `+scope.ts` selects the search columns and default sort.

```ts
export default defineScope({
	entity: user,
	read: {
		searchColumns: [users.name, users.email],
		defaultSort: { column: users.name, order: 'asc' },
	},
	enrich: { schema: userSelectSchema, run: projectImage },
})
```

The list route in `list/+server.ts` adds a filter.

```ts
export const GET = list({
	...requirePermission('list-users'),
	query: { enumFilters: { statusCode: userStatusCodeSchema.options } },
})
```

The status values come from `schema.ts`. The same options appear in the generated OpenAPI document.

## Predict the result

Suppose an authorized caller can read these three example accounts.

| Name | Email | Status |
| --- | --- | --- |
| Ada | ada@example.com | `active` |
| Ben | team-ada@example.com | `active` |
| Cara | ada-office@example.com | `expired` |

```http
GET /users/list?search=ada&statusCode=active&sort=name&order=asc&pageSize=1&page=2
```

The PostgreSQL adapter searches name and email for a case-insensitive substring. The status filter removes Cara. Ada and Ben remain, in that order. The second page contains Ben. The response includes this `meta` object.

```json
{ "page": 2, "pageSize": 1, "total": 2 }
```

Change `page` to `3`. The list is empty, and `total` remains `2`. If the caller loses access to Ben, the total falls to `1`.

## Review a new filter

Ask the agent to check each part of a collection change.

- **Query.** Publish the filter in OpenAPI. For an enum, use the schema options. For a custom range, declare the query in `read.query` and implement its predicate in `read.listWhere`.
- **Sort.** Use a declared field key such as `name`. The PostgreSQL adapter uses primary keys to break ties. A custom query needs a stable order too.
- **Page size.** Sprindle starts at page 1 with 10 rows per page. The client can request 1 to 200 rows. Return to page 1 when a filter changes.
- **Access.** Apply the same [record restrictions](/docs/sprindle/access/) to rows and totals. A custom `run` must include those restrictions in both queries.

To verify a custom filter, ask for one visible match, one row that fails the filter, and one match the caller cannot access. The response should contain one row and report a total of one.
