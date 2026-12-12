---
title: "Identity and access"
description: "Review who can call an operation and which records the operation can read or change."
---

Carta ships a role-based access control (RBAC) template. Your project can change or replace it. Start with the business rule. For example, a buyer can read purchase orders for their own branch. The design must say who can read orders and which orders they can see.

## Ask the agent to trace access

```text
Use $carta-module-development to review how this project grants access.
Trace one list request and one update through the API and web client.
Separate the session check, operation permission, and record limits.
Which checks would still run if a caller bypassed the page?
Report gaps and cite the files. Do not change the project.
```

If your project still uses the starter, compare the findings with these files under `apps/api/src/`.

| Question | Where to look |
| --- | --- |
| Who signed in? | `routes/+scope.ts` reads the session. The scope in `routes/(authenticated)/+scope.ts` requires one. |
| What can this user do? | `authorization.ts` resolves the active user, active role assignments, roles, and permissions. |
| Who can call this operation? | `identity.ts` supplies `requirePermission`. The route chooses the permission code from `authorization/catalog.ts`. |
| What does the web app know? | `routes/(authenticated)/me/+server.ts` returns the current identity and effective permissions. |

For example, `GET /roles/list` uses `requirePermission('list-roles')`. The helper checks the caller and declares the permission in the route metadata. The generated OpenAPI operation carries `x-permission: list-roles`. The web app reads that value in `apps/web/src/framework/routeAccess.ts` to decide which routes to show.

## Check record access separately

For the branch example, a general permission to list orders still leaves a question. Which branch should the database query use?

Ask the agent to derive the branch from the caller's verified identity. For standard Sprindle operations, a `before` hook can add predicates to `state.where` or supply server-owned fields in `state.values` when the operation supports them. The PostgreSQL adapter uses those values after client input.

For a custom `run`, check the database queries directly. Combine the record ID with the scope predicates for detail, update, and delete. Apply the same restrictions to [list rows and totals](/docs/sprindle/queries/). Set the branch on create from server data.

## Verify the boundary

Use an isolated database with two branches. Ask the agent to record the response and read the affected records again.

| Request | Expected result |
| --- | --- |
| Signed out, open a protected starter route | HTTP 401 |
| Signed in, missing the required starter permission | HTTP 403 |
| Authorized buyer, list orders | Rows and total cover only the buyer's branch. |
| Authorized buyer, request an order in another branch by ID | The server returns no order data. |
| Authorized editor, change an order in another branch | The server refuses the write. A fresh read shows the original order. |

If you replace the starter's RBAC template, decide how your system supplies identity and access decisions. When you keep the existing web client, preserve the [HTTP contract](/docs/http/) for `GET /me` and protected operations.
