---
title: "Routes and scopes"
description: "Trace a request through Sprindle file routes, inherited scopes, operation handlers, and error responses."
---

A Sprindle route connects an HTTP method and a URL to an operation. The directory determines the path. The named export in `+server.ts` determines the method. Each `+scope.ts` supplies rules for its directory and descendants.

## Trace a request

```text
Use $carta-module-development to trace GET /roles/detail/{id}.
Which scopes run? Where does the route get its entity?
Show the access check and the schema for a successful response.
Cite the source files and compare them with OpenAPI. Make no edits.
```

Start at `apps/api/src/routes/`. The starter resolves the session in `+scope.ts`. The `(authenticated)/+scope.ts` file requires a signed-in session. The `roles/+scope.ts` file inside that group binds the role entity.

Parentheses omit a directory from the URL. A directory named `[id]` captures a path parameter. The route at `(authenticated)/roles/detail/[id]/+server.ts` contains this declaration.

```ts
import { detail } from '@southneuhof/sprindle'
import { requirePermission } from '../../../../../identity'

export const GET = detail({ ...requirePermission('detail-roles') })
```

A successful request returns the role under `data`. Check the [access guide](/docs/sprindle/access/) if a valid session still receives HTTP 403.

## Choose the operation

The starter's Roles module demonstrates all five standard operations. The table uses OpenAPI path notation. A request replaces `{id}` with a record ID.

| Request | Sprindle factory | Success |
| --- | --- | --- |
| `GET /roles/list` | `list()` | 200 with `data` and `meta` |
| `GET /roles/detail/{id}` | `detail()` | 200 with `data` |
| `POST /roles/create` | `create()` | 201 with `data` |
| `PATCH /roles/update/{id}` | `update()` | 200 with `data` |
| `DELETE /roles/delete/{id}` | `deleteRoute()` | 200 with `{ "ok": true }` |

Expose only the actions in the approved design. A read-only catalog can use list and detail alone.

Use a custom `run` when a standard operation needs a transaction or a join. For a different HTTP contract, use `defineRoute`. Declare the applicable `params`, `query`, and `input` schemas. Sprindle checks access before it parses these values. Declare the public `response` and any additional `errors` so the client can read the contract.

## Return an actionable error

The starter refuses to delete a role with active assignments. The delete handler locks the role in a transaction and counts active assignments. A role with two assignments returns HTTP 409.

```json
{
	"error": "role_in_use",
	"message": "The role has active assignments.",
	"details": { "assignmentCount": 2 }
}
```

The client can use `error` to choose the next action. For a field error, use `issues` with a path that matches the form. For example, a Products handler can report a duplicate SKU with Sprindle's `validationError` helper.

```ts
throw validationError([{ path: ['sku'], message: 'This SKU is already in use.' }])
```

This returns HTTP 400. Map only the relevant database constraint to that field. Ask the agent to show the response and confirm that the [Loom form](/docs/loom/forms/) displays the message next to the SKU.

After a route change, [regenerate the contract](/docs/sprindle/openapi/) and check the method, path, permission, and response status. See the [Sprindle reference](/docs/reference/sprindle/) for public exports.
