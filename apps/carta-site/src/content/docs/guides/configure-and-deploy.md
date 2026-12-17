---
title: Configure, deploy, and update
description: Switch from local PGlite to PostgreSQL, configure S3 storage, run browser proof, host the app, and pull upstream updates.
---
This guide covers configuration, database switching, verification gates, hosting, and upstream framework updates for developers and operators.

## Switch from local PGlite to PostgreSQL

`pnpm setup:local` defaults to embedded local PGlite databases using `pglite://.local/db/*` URLs. Embedded PGlite runs real PostgreSQL queries on disk with zero server installation, subject to two limits:

- Each PGlite data folder locks to one OS process at a time. Stop `pnpm dev` before running migrations, seeds, or database tests against the same folder.
- Production builds and `NODE_ENV=production` refuse `pglite://` URLs.

Switch to a dedicated PostgreSQL server for larger datasets, shared team environments, CI pipelines, and production deployment.

1. Create separate PostgreSQL databases for development, API tests, and browser tests.
2. Replace the `pglite://` `DATABASE_URL` values in `apps/api/.env`, `apps/api/.env.test`, and `apps/api/.env.e2e` with `postgresql://` connection strings, and update `CARTA_TEST_DATABASE_NAME` and `CARTA_E2E_DATABASE_NAME` to match your PostgreSQL database names.
3. Verify connectivity and apply migrations:

```sh
pnpm module:preflight -- --needs api,web,test
pnpm --filter @southneuhof/api db:migrate
pnpm --filter @southneuhof/api db:seed
```

No Drizzle schemas, migrations, or application queries change when you switch `DATABASE_URL`.

## Manage local environments and ports

`pnpm setup:local` creates any missing `.env` files from templates without overwriting existing files. Verify configuration and local services anytime with preflight:

```sh
pnpm module:preflight -- --needs api,web,test,browser,storage
```

Omit `storage` from `--needs` if your app does not use S3-compatible uploads.

Keep your port settings aligned across `apps/api/.env` and `apps/web/.env`:

- `API_PORT` and `BETTER_AUTH_URL` in `apps/api/.env` must match `VITE_API_URL` in `apps/web/.env`.
- `APP_ORIGIN` in `apps/api/.env` must match the origin served by `WEB_PORT` in `apps/web/.env`.
- `apps/api/.env.test` and `apps/api/.env.e2e` must point to isolated databases so test runs never touch development data.

## Set up S3 or MinIO file uploads

Carta uploads files directly from the browser using authenticated, short-lived `PUT` URLs issued by the API. File bytes go straight to object storage instead of passing through the Node server.

Set these four variables in `apps/api/.env`:

```sh
S3_ENDPOINT=http://localhost:9000
S3_BUCKET=your-bucket
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key
```

Confirm two requirements for browser uploads:

1. `S3_ENDPOINT` must be reachable from the user's browser.
2. The bucket CORS policy must allow `PUT` requests from `APP_ORIGIN` and allow the `Content-Type` header.

Run `pnpm module:preflight -- --needs storage` to verify the bucket connection.

## Configure verification gates and browser proof

After changing Drizzle schemas, seeds, or API routes, run `pnpm module:sync` to keep databases, OpenAPI output, and web types aligned.

| Change | Command | What it runs |
| --- | --- | --- |
| New or altered Drizzle schema | `pnpm module:sync --generate <name>` | Generates SQL migration, migrates and seeds dev and test databases, rebuilds OpenAPI, and regenerates web route types |
| Edited migration or seed script | `pnpm module:sync --db` | Migrates and seeds dev and test databases, rebuilds OpenAPI, and regenerates web route types |
| Route, permission, or response schema edit only | `pnpm module:sync` | Rebuilds `apps/api/.carta/openapi.json` and regenerates web API and route types |

If the isolated test database falls out of sync after repeated schema experiments, reset and reseed it without touching your development database:

```sh
pnpm --filter @southneuhof/api db:refresh:test
```

During active edits, stay on the fast scoped loop to catch lint and type issues early:

```sh
pnpm verify:module --scope api --fast
pnpm verify:module --scope web --fast
```

Run `pnpm format` if web formatting fails. Once all edits are complete, run the full module gate from the workspace root:

```sh
pnpm verify:module
```

Failure logs write to `.local/verification/verify-module/` so you or your agent can inspect the exact error without rerunning unrelated checks.

To prove rendered screens on desktop and mobile viewports, run `pnpm verify:ui` with a local JSON configuration file:

```sh
pnpm verify:ui --config .local/verify-suppliers.json
```

Create a configuration file like this example:

```json
{
	"startServers": true,
	"login": {
		"email": "admin@example.com",
		"password": "demo-password"
	},
	"routes": [
		{ "name": "suppliers-list", "path": "/suppliers", "auth": true },
		{ "name": "suppliers-new", "path": "/suppliers/new", "auth": true }
	]
}
```

Use the administrator credentials from `apps/api/.env` (`CARTA_ADMIN_EMAIL` and `CARTA_ADMIN_PASSWORD`). Because `startServers: true` launches the API against `apps/api/.env`, stop `pnpm dev` first when using embedded PGlite, and use an isolated target before running scripts that mutate records.

For multi-step client interactions that simple route visits cannot cover, pass `--script <path.mjs>` to `pnpm verify:ui`. After each run, inspect `report.json` and `contact-sheet.png` in the output directory. Run database-sharing tests and browser commands one at a time, never in parallel.

When reviewing tests and database changes before merging:

- Inspect every generated `.sql` file under `apps/api/drizzle/` to verify indexes, constraints, and nullability match existing data.
- Keep Vitest tests focused on observable application behavior, including HTTP 403 permission checks, uniqueness and conflict rules verified by fresh database reads, and business calculations.
- Skip tautological tests that mirror framework wiring, repeat TypeScript checks, or assert static UI labels.

## Pair the web app with another backend

`apps/web` communicates with the API strictly through OpenAPI 3.1 and the Carta HTTP wire protocol. You can replace `apps/api` with another backend written in any language if it implements the same contract:

1. Publish an OpenAPI 3.1 JSON document declaring routes, request and response schemas, and `x-permission` codes on protected operations.
2. Return standard JSON envelopes (`{ data, meta }` for collections, `{ data }` for single records, `{ ok: true }` for deletes, and `{ error, message?, issues?, details? }` for errors).
3. Serve `GET /me` returning `{ data: { userId, user, roleCodes, permissions } }` or HTTP 401 when unauthenticated.
4. Set `source` in `apps/web/carta.api.json` to a path relative to `apps/web` or an HTTP or HTTPS URL, or override it per command with `CARTA_OPENAPI_SOURCE`, and set `VITE_API_URL` in `apps/web/.env`.
5. Run `pnpm --filter @southneuhof/framework-web api:sync` to regenerate typed clients, runtime schemas, and permission constants.

## Host the web app

`apps/web` builds into a static client-side bundle with `pnpm --filter @southneuhof/framework-web build`. Because Vue Router uses HTML5 history, configure your static host to serve `index.html` for unknown paths.

For example, in nginx:

```nginx
location / {
	try_files $uri /index.html;
}
```

Set `APP_ORIGIN` on the API server to match your deployed web origin and allow credentials when the API runs on a different origin.

## Pull upstream Carta updates

Framework packages live as Git subtrees in `packages/sprindle`, `packages/loom`, and `packages/spool`. Because your app code lives in `apps/`, you can pull framework updates safely with your coding agent.

Check current subtree sources and branches without changing remotes:

```sh
pnpm packages:status
```

Send this prompt to run an upstream update safely:

```text
Follow docs/framework-sync.md to update our Carta framework packages.
Create a local backup branch first, stash any uncommitted work with a recorded commit ID, run pnpm carta:update, adapt our app code to any contract changes, restore my stashed work, and run pnpm type-check and pnpm test.
Do not push to any remote.
```

`pnpm carta:update` pulls package subtrees, installs dependencies, runs `pnpm type-check`, and runs `pnpm test`. Inspect the agent's report for updated package revisions, local adaptations, and check results before pushing.

Next, look up workspace commands, skills, environment files, and starter routes in [Commands and workspace](/docs/reference/commands/).
