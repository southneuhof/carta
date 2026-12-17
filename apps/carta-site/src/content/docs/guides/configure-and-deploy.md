---
title: Configure, update, and operate
description: Manage local environments, direct S3 uploads, alternate backends, static web hosting, and upstream Carta updates.
---
This guide covers day-two operations for running, hosting, and upgrading a Carta project.

## Manage local environments and ports

`pnpm setup:local` creates any missing `.env` files from templates without overwriting your settings. Verify configuration and local services anytime with preflight:

```sh
pnpm module:preflight -- --needs api,web,test,browser,storage
```

Omit `storage` from `--needs` if your app does not use S3-compatible uploads.

Keep your port settings consistent across `apps/api/.env` and `apps/web/.env`:

- `API_PORT` and `BETTER_AUTH_URL` in `apps/api/.env` must match `VITE_API_URL` in `apps/web/.env`.
- `APP_ORIGIN` in `apps/api/.env` must match the origin served by `WEB_PORT` in `apps/web/.env`.
- `apps/api/.env.test` and `apps/api/.env.e2e` must point to separate PostgreSQL databases so test runs never touch development data.

## Set up S3 or MinIO file uploads

Carta uploads files directly from the browser using authenticated, short-lived `PUT` URLs issued by the API. File bytes go straight to object storage instead of passing through the Node server.

Set these four variables in `apps/api/.env`:

```sh
S3_ENDPOINT=http://localhost:9000
S3_BUCKET=your-bucket
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key
```

Ensure two requirements are met for browser uploads:

1. `S3_ENDPOINT` must be reachable from the user's browser.
2. The bucket CORS policy must allow `PUT` requests from `APP_ORIGIN` and allow the `Content-Type` header.

Run `pnpm module:preflight -- --needs storage` to verify the bucket connection.

## Pair the web app with another backend

`apps/web` communicates with the API strictly through OpenAPI 3.1 and the Carta HTTP wire protocol. You can replace `apps/api` with another backend written in any language if it implements the same contract:

1. Publish an OpenAPI 3.1 JSON document declaring routes, request and response schemas, and `x-permission` codes on protected operations.
2. Return standard JSON envelopes (`{ data, meta }` for collections, `{ data }` for single records, `{ ok: true }` for deletes, and `{ error, message?, issues?, details? }` for errors).
3. Serve `GET /me` returning `{ data: { userId, user, roleCodes, permissions } }` or HTTP 401 when unauthenticated.
4. Set `source` in `apps/web/carta.api.json` to a path relative to `apps/web` or an HTTP(S) URL (or override it per command with `CARTA_OPENAPI_SOURCE`), and set `VITE_API_URL` in `apps/web/.env`.
5. Run `pnpm --filter @southneuhof/framework-web api:sync` to regenerate typed clients, runtime schemas, and permission constants.

## Host the web app

`apps/web` builds into a static client-side bundle (`pnpm --filter @southneuhof/framework-web build`). Because Vue Router uses HTML5 history, configure your static host to serve `index.html` for unknown paths.

For example, in nginx:

```nginx
location / {
	try_files $uri /index.html;
}
```

Ensure `APP_ORIGIN` on the API server matches your deployed web origin and allows credentials if the API runs on a different origin.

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

Next, look up workspace commands and starter paths in [Commands and workspace](/docs/reference/commands/).
