---
title: "Resources and the web client"
description: "Trace a page to its OpenAPI operation and share record fields across Loom views."
---
A Loom resource describes one kind of record. For a product, the list, detail page, and edit form can share the name and SKU. Each operation decides which fields to show, how to load data, and which action the user can take.

Start with a [module design](/docs/products/). Ask the agent to map the design to your project's API before it writes the pages.

```text
Use $carta-module-development to map the approved Products
design to the web app. Show the API method, path, record ID,
permission, and fields for each page. Identify any missing
contract details before you implement the resource.
```

## Find the generated client

The starter reads its OpenAPI 3.1 source from `apps/web/carta.api.json`. The web app sends requests to `VITE_API_URL`. A local contract file and a remote API can describe different versions. Check both when the code passes type checks but the browser request fails.

For a contract-only change in the Carta workspace, ask the agent to run `pnpm module:sync`. It rebuilds the API contract and generates client metadata, TypeScript types, and route types. Change the source contract if a field is missing from `apps/web/src/api`. A later sync replaces edits to generated files.

## Read a resource

This reduced example uses the optional Permissions module in the starter. It shows how a list and detail page can use the same record ID and labels.

```ts
import { defineResource } from '@southneuhof/loom'
import { api } from '@/framework/api'
import { permissionRoutes } from '@/framework/routeAccess'
import type { z } from 'zod/v4'

const schema = api.recordSchema('/permissions/detail/{id}')

export const permissionResource = defineResource({
	key: 'permissions',
	identity: (record: z.output<typeof schema>) => record.id,
	fields: {
		permissionCode: { label: 'Code' },
		name: { label: 'Name' },
		description: { label: 'Description' },
	},
	list: {
		...permissionRoutes.list,
		load: api.collection('/permissions/list'),
		columns: ['permissionCode', 'name'],
	},
	detail: {
		...permissionRoutes.detail,
		load: api.record('/permissions/detail/{id}'),
		fields: ['permissionCode', 'name', 'description'],
	},
})
```

The resource key identifies the collection. `identity` identifies one record within it. Use a stable ID even when a user can rename the record. The application supplies the [routes and permissions](/docs/loom/navigation/) through `permissionRoutes`.

## Pick the client operation

Import `api` from `@/framework/api` in the web app.

| Need | Client operation |
|---|---|
| Load a list with its pagination metadata | `api.collection(path)` returns a loader. |
| Load one record by ID | `api.record(path)` returns a loader. A missing record returns `undefined` on HTTP 404. |
| Build a form | `api.bodySchema(method, path)` reads the generated request schema. |
| Send a typed request | `api.call(method, path, options)` unwraps the response data. |
| Bind a write to a command | `api.mutate(method, path)` returns a function that takes request options. |
| Fetch a file | `api.download(path, options)` returns a blob. |

## Review the result

Open a record from the [list](/docs/loom/views/) and check its ID against the detail request. Edit a field and return to the list. If another resource also shows the changed value, ask the agent to check its cache key and the write's `invalidates` list.

See the [HTTP wire protocol](/docs/http/) for response shapes and the [Loom reference](/docs/reference/loom/) for package exports.
