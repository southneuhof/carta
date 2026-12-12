---
title: What is Sprindle?
description: Follow a product save through a Sprindle route, its access rules, and the database. See how the web app learns what the API accepts.
---

Sprindle is the API framework in Carta’s starter. It uses files and folders to define the requests your server accepts. Hono, the underlying web framework, sends each request to the matching route.

In [Your first module](/docs/products/), an editor can create a product and a viewer can only read it. The web app can hide the **Save** button from viewers. The API still has to enforce that rule for every request.

## Follow a save

An editor enters a name and the product code `A-100`, then selects **Save**. Follow the request through the Products module.

1. A **route** connects an HTTP method and path to an **operation**. For example, the `POST` handler in `products/create/+server.ts` handles `POST /products/create`.
2. A **scope** supplies rules that several routes share. A parent folder’s `+scope.ts` can require a signed-in user for every Products route. The create operation also checks whether that user can add products.
3. A **schema** defines the input the operation accepts. The editor supplies the name and code. The server supplies the creation time.
4. An **entity** connects the product table to the schemas for reading and writing products. The standard create operation uses the entity to save the record.

Your project defines the access rules. Carta includes a role-based access template that you can replace. You can also write a custom operation when a task needs more than a standard read or write.

## Where a business rule belongs

Suppose two editors submit `A-100` and `a-100` at the same time. The catalog treats those codes as equal. Both requests can pass a check for an available code before either write finishes.

A unique index on the lowercase code lets the database accept only one write. The API can then report the duplicate as an issue on the `sku` field. [Loom](/docs/loom/) uses that field name to show the message beside the code.

## What the web app knows

Sprindle generates an OpenAPI description from the routes and their schemas. Carta uses it to generate web types. The web app can tell which fields to send without importing the database table.

The contract describes the request. To check what the server actually enforces, ask your agent to trace a write.

```text
Use $carta-module-development to trace a product save in this project.
Where does the API check the editor’s access? Which fields can
the request set? What prevents two editors from saving the same
code? Show the relevant files and the response for a duplicate.
Flag anything that exists only in the design. Make no edits.
```

Continue with [tables, schemas, and entities](/docs/sprindle/overview/) for storage or [routes and scopes](/docs/sprindle/routes/) for request handling.
