---
title: How Carta works
description: Understand the four parts of a Carta project, how a request moves through the app, and where project files live.
---
A Carta project keeps your business rules, agent instructions, web pages, and server code in one repository. You own the app and its rules. You can keep or replace the starter's role-based access control template.

## The four parts of a Carta project

Every Carta project separates work into four parts.

1. **Your rules and plans.** Files in `CONTEXT.md` and `plans/` describe in plain English what each feature must do and who can use it.
2. **Agent instructions.** Files in `AGENTS.md` and `.agents/skills/` guide your coding agent so it follows project rules and checks its own work.
3. **The web app.** [Loom](/docs/loom/) builds the Vue pages, lists, and forms that your team opens in a browser.
4. **The API and database.** [Sprindle](/docs/sprindle/) runs the server that checks who is signed in, enforces your rules, and stores records in PostgreSQL.

Carta generates the web app's connection code directly from the API's OpenAPI description. When the API changes, Carta regenerates the web client so the screens and the server stay in sync.

## How a request moves through Carta

Follow what happens when an editor searches for `A-100` in the [product catalog](/docs/products/).

1. The Loom list loads products through a resource. The resource defines the record ID, columns, and list operation.
2. The generated web client sends the search term to the API.
3. Sprindle checks who is signed in and what that user can read. The query limits results to matching products that the editor can see, then counts and pages them.
4. Loom displays the matching records from `data` and uses `meta` for pagination.

If a search finds a product by name but misses its SKU, ask your agent to trace the request.

```text
Trace how Products search handles A-100. Compare the web query,
the OpenAPI contract, and the columns the API searches.
Show the first point where the observed behavior differs from
plans/products/design.md. Cite file paths. Do not edit anything.
```

For a request you can trace in a fresh checkout, see the [Users example](/docs/users/).

## Project files

Each location in a Carta project has one responsibility.

| Location | Responsibility |
| --- | --- |
| `AGENTS.md`, `.agents/skills/` | Project rules and procedures for agents |
| `CONTEXT.md`, `plans/<module>/design.md` | Shared terms and decisions about one module |
| `apps/api/src/routes/` | API scopes, tables, entities, schemas, and operations |
| `apps/api/src/authorization/` | The starter's permission catalog and access rules |
| `apps/api/.carta/openapi.json` | Generated API contract |
| `apps/web/carta.api.json`, `apps/web/src/api/` | Contract source setting and generated client files |
| `apps/web/src/routes/` | Vue pages, layouts, resources, and form schemas |
| `apps/web/src/framework/`, `apps/web/src/manifest/` | Client adapters, route access, and navigation |
| `packages/` | Reusable framework packages |
| `apps/carta-site/` | This documentation site |

Keep product rules in the module that uses them. For example, the Products module defines the format of its SKU.

## Frameworks

Carta includes four packages for server routes, browser pages, controls, and exports.

| Guide | Scope |
| --- | --- |
| [Sprindle](/docs/sprindle/) | API routes, data, and access rules |
| [Loom](/docs/loom/) | Vue resources, lists, and forms |
| [Loom M3](https://loom-m3.southneuhof.tech/) | Controls such as date pickers and menus |
| [Spool](/docs/loom/exports/) | Print layouts and Excel workbooks |

To connect another backend, follow the [HTTP protocol](/docs/http/).
