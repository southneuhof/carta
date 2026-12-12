---
title: "OpenAPI and client generation"
description: "Sync a Sprindle route with the Vue client or connect the client to a different backend."
---

Carta generates web types from OpenAPI 3.1. Two settings control which API the web app uses. The generator reads the **contract source**. The browser sends requests to the **runtime URL**. Check both when a page compiles but calls the wrong server.

## Sync an API change

For a route or schema change that needs no database migration, send this prompt.

```text
Use $carta-module-development to sync the changed API contract.
Show the operation before and after the change, including its
permission, input, and public response. Check the web callers.
Report which contract source and runtime URL the project uses.
```

From the workspace root, `pnpm module:sync` runs the following steps.

1. The API generates the route manifest and writes `apps/api/.carta/openapi.json`. The running API also serves `GET /openapi.json`.
2. The web generator reads `apps/web/carta.api.json`. Its default source is `../api/.carta/openapi.json`, relative to `apps/web`.
3. The generator writes path and payload types to `apps/web/src/api/schema.d.ts`. It writes permissions and runtime schemas to `apps/web/src/api/meta.ts`. The `routes:generate` command also generates route types.

When a field changes, update the source schema and run the sync again. Manual edits to generated files disappear on the next sync. For changes to stored data, use the [migration workflow](/docs/sprindle/overview/#inspect-the-migration).

## Inspect an operation

In a starter checkout, run this command at the workspace root after the sync.

```sh
node -p "require('./apps/api/.carta/openapi.json').paths['/roles/list'].get['x-permission']"
```

Expect `list-roles`. The web app looks up that permission with `permission('GET', '/roles/list')` in `apps/web/src/framework/routeAccess.ts`. If the value is missing, check the route metadata and the contract source.

## Connect a different backend

The web client can use another server that implements the [Carta HTTP wire protocol](/docs/http/). Ask the agent to compare the server's contract with the operations your pages use before it changes the client.

1. Publish the server's OpenAPI 3.1 JSON document. Bundle external references into the document.
2. In `apps/web/carta.api.json`, set `source` to its path or HTTP URL. The example below assumes a local server on port 8080.
3. Set `VITE_API_URL` in `apps/web/.env` to the server's base URL, such as `http://localhost:8080`. Restart the web dev server.
4. Run `pnpm --filter @southneuhof/framework-web api:sync` to generate the client using that contract. Update resource paths and permission lookups if they changed.

```json
{ "source": "http://localhost:8080/openapi.json" }
```

If generation still reads the old document, check `CARTA_OPENAPI_SOURCE`. This environment variable takes precedence over the file setting.

## Check a signed-in request

Ask the agent to verify sign-in, `GET /me`, one protected list, and sign-out in the browser. Check the request origin and response body. For different web and API origins, the server must accept the web origin and credentialed requests. If the server uses a different session flow, adapt the project's authentication screens.

A successful sync checks the document. A browser request also checks the server, cookies, and access decisions.
