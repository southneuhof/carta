---
title: How Carta fits together
description: Locate a module in the workspace and trace a product search through the web app, HTTP contract, and database.
---
A Carta project includes a TypeScript application, framework packages, and instructions for coding agents. The starter gives you an application you can change. For example, you can replace its role-based access control (RBAC) template with your own access rules.

The starter uses [Sprindle](/docs/sprindle/) to build the API and [Loom](/docs/loom/) to build the web app. The API describes its operations in OpenAPI. Carta uses that description to generate the types the web app uses for requests and responses.

## Follow a product search

Suppose an editor enters `A-100` in the catalog you built in [Your first module](/docs/products/).

1. A Vue route renders a Loom list. The **resource** defines the record identity, columns, and load operation.
2. The generated client sends the search term to the API. The OpenAPI document defines which query fields the operation accepts.
3. In the starter API, a Sprindle route checks access. The query applies record visibility and the search term before it counts and pages the results.
4. The API returns the matching records in `data` and the page information in `meta`. Loom uses both to render the list.

If the list finds the product by name but misses its code, an agent can trace the first step that loses the code.

```text
Trace how Products search handles A-100. Compare the web query,
the OpenAPI contract, and the columns the API searches.
Show the first point where the observed behavior differs from
plans/products/design.md. Cite file paths. Do not edit anything.
```

For an example that ships with the starter, [follow the Users request](/docs/users/).

## Find the owner of a change

| Location | Responsibility |
| --- | --- |
| `AGENTS.md`, `.agents/skills/` | Project rules and procedures for agents |
| `CONTEXT.md`, `plans/<module>/design.md` | Shared terms and decisions about one module |
| `apps/api/src/routes/` | API scopes, tables, entities, schemas, and operations |
| `apps/api/src/authorization/` | The starter’s permission catalog and access rules |
| `apps/api/.carta/openapi.json` | Generated API contract |
| `apps/web/carta.api.json`, `apps/web/src/api/` | Contract source setting and generated client files |
| `apps/web/src/routes/` | Vue pages, layouts, resources, and form schemas |
| `apps/web/src/framework/`, `apps/web/src/manifest/` | Client adapters, route access, and navigation |
| `packages/` | Reusable framework packages |
| `apps/carta-site/` | This documentation site |

Ask the agent to keep product rules in the application. A rule about the format of your SKU belongs to Products.

## Choose a framework guide

| Question | Guide |
| --- | --- |
| Who can save a product, and which rules must the server enforce? | [What is Sprindle?](/docs/sprindle/) |
| How do a list, a detail page, and a form share the same product fields? | [What is Loom?](/docs/loom/) |
| How does a date picker or a menu work? | [Loom M3 controls](https://loom-m3.southneuhof.tech/) |
| How can a user print a report or create a workbook? | [Spool exports](/docs/loom/exports/) |
| Can the web app use a different backend? | [Carta HTTP wire protocol](/docs/http/) |
