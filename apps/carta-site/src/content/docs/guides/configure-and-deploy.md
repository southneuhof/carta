---
title: Configure, deploy, and update
description: Switch to PostgreSQL, configure S3 storage, run verification gates, host the app, and pull upstream updates.
---
## Switch from local PGlite to PostgreSQL

`pnpm setup:local` configures local PGlite databases under `.local/db/`. Two limits apply:

- One OS process can open a PGlite folder at a time. Stop `pnpm dev` before running migrations, seeds, or database tests against the same folder.
- Production builds and `NODE_ENV=production` refuse `pglite://` URLs.

Switch to a PostgreSQL server for shared environments, CI, larger datasets, and production:

1. Create separate databases for development, API tests, and browser tests.
2. Replace `pglite://` `DATABASE_URL` values in `apps/api/.env`, `apps/api/.env.test`, and `apps/api/.env.e2e` with `postgresql://` URLs, and update `CARTA_TEST_DATABASE_NAME` and `CARTA_E2E_DATABASE_NAME`.
3. Verify connectivity and apply migrations:

```sh
pnpm module:preflight -- --needs api,web,test
pnpm --filter @southneuhof/api db:migrate
pnpm --filter @southneuhof/api db:seed
```

Drizzle schemas, migrations, and queries do not change.

## Local environments and ports

`pnpm setup:local` writes missing `.env` files from templates without overwriting existing ones. Check local settings and services with preflight:

```sh
pnpm module:preflight -- --needs api,web,test,browser,storage
```

Omit `storage` if your app does not use file uploads.

Keep ports aligned across `apps/api/.env` and `apps/web/.env`:

- `API_PORT` and `BETTER_AUTH_URL` in `apps/api/.env` must match `VITE_API_URL` in `apps/web/.env`.
- `APP_ORIGIN` in `apps/api/.env` must match the origin served by `WEB_PORT` in `apps/web/.env`.
- `apps/api/.env.test` and `apps/api/.env.e2e` must point to separate databases from development.
- `apps/api/.env.e2e` must point to a separate storage bucket from development.

## Switch from local storage to S3

`pnpm setup:local` configures local file storage with `S3_ENDPOINT=local://.local/storage` under `.local/storage/`. `apps/api/.env` uses `S3_BUCKET=carta-dev` and `apps/api/.env.e2e` uses `S3_BUCKET=carta-e2e`, so file uploads work locally without an external bucket. Production builds and `NODE_ENV=production` refuse `local://` endpoints.

Before deploying, switch to an S3-compatible service such as AWS S3, Cloudflare R2, or Neon Object Storage. With S3-compatible storage, browsers upload files directly to the bucket with short-lived `PUT` URLs signed by the API.

Set these variables in `apps/api/.env`:

```sh
S3_ENDPOINT=https://your-s3-endpoint
S3_BUCKET=your-bucket
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key
```

Check two requirements:

1. `S3_ENDPOINT` must be reachable from the user's browser.
2. Bucket CORS must allow `PUT` requests from `APP_ORIGIN` with the `Content-Type` header.

Verify the storage target with `pnpm module:preflight -- --needs storage`.

## Verification gates and browser proof

Run `pnpm module:sync` after changing Drizzle schemas, seeds, or API routes.

| Change | Command | What it runs |
| --- | --- | --- |
| New or edited Drizzle schema | `pnpm module:sync --generate <name>` | Generates SQL migration, migrates and seeds dev and test databases, rebuilds OpenAPI, and regenerates web types |
| Edited migration or seed | `pnpm module:sync --db` | Migrates and seeds dev and test databases, rebuilds OpenAPI, and regenerates web types |
| Route, permission, or response edit | `pnpm module:sync` | Rebuilds `apps/api/.carta/openapi.json` and regenerates web API and route types |

Reset only the test database when schema experiments leave it out of sync:

```sh
pnpm --filter @southneuhof/api db:refresh:test
```

Use scoped checks during edits, then run the full gate from the workspace root:

```sh
pnpm verify:module --scope api --fast
pnpm verify:module --scope web --fast
pnpm verify:module
```

Run `pnpm format` if web formatting fails. Failure logs are written to `.local/verification/verify-module/`.

Run browser checks with a local JSON config:

```sh
pnpm verify:ui --config .local/verify-suppliers.json
```

Example config:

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

Use `CARTA_ADMIN_EMAIL` and `CARTA_ADMIN_PASSWORD` from `apps/api/.env`. Stop `pnpm dev` before running `startServers: true` against local PGlite, and point mutating scripts at an isolated database. Pass `--script <path.mjs>` for multi-step interactions, then check `report.json` and `contact-sheet.png`. Run database-sharing commands one at a time.

## Pair the web app with another backend

`apps/web` can talk to any backend that implements the Carta HTTP wire protocol and OpenAPI 3.1:

1. Publish an OpenAPI 3.1 JSON document with routes, request and response schemas, and `x-permission` codes on protected operations.
2. Return `{ data, meta }` for collections, `{ data }` for single records, `{ ok: true }` for deletes, and `{ error, message?, issues?, details? }` for errors.
3. Serve `GET /me` returning `{ data: { userId, user, roleCodes, permissions } }`, or HTTP 401 when signed out.
4. Set `source` in `apps/web/carta.api.json`, or override it with `CARTA_OPENAPI_SOURCE`, and set `VITE_API_URL` in `apps/web/.env`.
5. Run `pnpm --filter @southneuhof/framework-web api:sync`.

## Host the web app

Build the static bundle with `pnpm --filter @southneuhof/framework-web build`. Configure your static host to fall back to `index.html` for Vue Router history paths:

```nginx
location / {
	try_files $uri /index.html;
}
```

Set `APP_ORIGIN` on the API server to your deployed web origin and allow credentials for cross-origin setups.

## Pull upstream Carta updates

Framework packages live as Git subtrees in `packages/sprindle`, `packages/loom`, and `packages/spool`.

Inspect current subtree sources without changing remotes:

```sh
pnpm packages:status
```

Run an upstream update with this prompt:

```text
Follow docs/framework-sync.md to update our Carta framework packages.
Create a local backup branch first, stash any uncommitted work with a recorded commit ID, run pnpm carta:update, adapt our app code to any contract changes, restore my stashed work, and run pnpm type-check and pnpm test.
Do not push to any remote.
```

`pnpm carta:update` pulls package subtrees, installs dependencies, and runs `pnpm type-check` and `pnpm test`.
