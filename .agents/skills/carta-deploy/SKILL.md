---
name: carta-deploy
description: Deploy a Carta app to Vercel or Cloudflare Workers using platform integrations, CLIs, or Git-connected builds, wire PostgreSQL and S3-compatible storage, run migrations, and verify the live deployment.
---

# Deploy Carta

Deploy a Carta app by picking the first available authenticated transport, reading the matching provider guide, wiring PostgreSQL and S3-compatible storage, running migrations, and verifying the live deployment.

## Transport order

For each provider action (project, env vars, database, storage, deploy), use the first transport that is already available:

1. **Connected integration or MCP tool.** Use an already-authenticated platform integration directly instead of asking for a CLI login or token.
2. **Authenticated CLI.** Run `pnpm env:probe` once to see which CLIs (`gh`, `vercel`, `wrangler`, `neon`) are installed and authenticated.
3. **Git-connected build or dashboard step.** Push to the connected repository or guide the user through the provider dashboard when no integration or CLI is available.

## Providers

Read the provider guide before running provider operations.

| Provider | Support | Reference |
|---|---|---|
| Vercel | Single same-origin project (`apps/web` static CDN and `apps/api` mounted at `/_api` on Node.js 24 Fluid Compute) | [providers/vercel.md](providers/vercel.md) |
| Cloudflare Workers | Single same-origin Worker (`apps/web` Workers Static Assets and `apps/api` mounted at `/_api` with per-request PostgreSQL or Hyperdrive) | [providers/cloudflare.md](providers/cloudflare.md) |

## Environment contract

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL URL. Embedded `pglite://` throws in production. Hosted builds run advisory-locked migrations automatically when set (preferring `DATABASE_URL_UNPOOLED` or `POSTGRES_URL_NON_POOLING`). |
| `BETTER_AUTH_SECRET` | Yes | At least 32 random characters (`openssl rand -base64 32`). |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | For asset flows | S3-compatible bucket. Local `local://` throws in production. [s3.ts](../../../apps/api/src/storage/s3.ts) loads storage lazily and uses path-style SigV4 `us-east-1` signing (Neon Object Storage, Cloudflare R2, Tigris, MinIO, AWS S3 `us-east-1`). |
| `BETTER_AUTH_URL`, `APP_ORIGIN` | Provider-dependent | Public API origin and comma-separated trusted web origins. Check the provider guide for automatic defaults. |
| `CARTA_ADMIN_EMAIL`, `CARTA_ADMIN_PASSWORD` | Optional scripted seed | Used only for CLI `db:seed`. Omit when using the first-run web setup at `/auth/setup`. |
| `CARTA_BUILD_MIGRATE`, `CARTA_SKIP_BUILD_MIGRATE` | Optional | Set `CARTA_BUILD_MIGRATE=1` to run migrations in custom CI builds, or `CARTA_SKIP_BUILD_MIGRATE=1` to disable automatic hosted-build migrations. |

## Database and storage provisioning

Use existing PostgreSQL and S3-compatible storage when provided, or default to Neon.

- **Neon (PostgreSQL and Object Storage, default, no credit card required).** Provides serverless PostgreSQL and S3-compatible Object Storage (5 GB free per project, path-style `us-east-1`, default CORS enabled, branching). Provision via integration or `neon` CLI (`neon credentials create --scope storage:read --scope storage:write --name <name>`), mapping `token_id` to `S3_ACCESS_KEY` and `s3_secret_access_key` to `S3_SECRET_KEY`. Free egress (5 GB/month) is shared; for heavy media egress, pair Neon Postgres with Cloudflare R2 (10 GB free, zero egress, payment method required).
- **Existing PostgreSQL or other S3 buckets.** Reject `pglite://` and `local://`. Skip `S3_*` if the app has no file uploads. Never echo secrets into logs or files.

## Deploy workflow

Run steps in order. Pause for explicit confirmation before migrating a live production database from the shell or deploying to Production.

1. **Select target and provider.** Inspect active integrations (and run `pnpm env:probe` if using the shell), confirm provider and Preview vs Production target when unclear, and read `providers/<provider>.md`.
2. **Connect project and wire env vars.** Link or create the provider project, provision or connect `DATABASE_URL`, generate `BETTER_AUTH_SECRET` if absent, wire `S3_*` if needed, and sync env vars to the target environment.
3. **Build, migrate, and deploy.**
   - **Hosted build (integration or Git-connected).** `build:vercel` and `build:cloudflare` run idempotent PostgreSQL migrations automatically on `VERCEL=1`, `WORKERS_CI=1`, or `CF_PAGES=1`. Trigger the deploy.
   - **Local prebuilt or CLI deploy.** Run the provider build locally and run migrations against the target database before deploying:
     ```sh
     DATABASE_URL="<postgres-url>" pnpm --filter @southneuhof/api db:migrate
     ```
4. **Initialize the first administrator.** On an empty database, visiting the deployed app redirects to `/auth/setup`, creates the first administrator, seeds permissions, and locks `/auth/setup`. For headless seeding instead, run `db:seed` once:
   ```sh
   DATABASE_URL="<postgres-url>" BETTER_AUTH_SECRET="<secret>" BETTER_AUTH_URL="<url>" CARTA_ADMIN_EMAIL="<email>" CARTA_ADMIN_PASSWORD="<password>" pnpm --filter @southneuhof/api db:seed
   ```
5. **Verify live endpoints.** Confirm HTTP `200` on `<url>/_api/health`, `<url>/_api/openapi.json` (JSON), `<url>/_api/setup/status` (JSON), and `<url>/` (HTML). Report the live URL, whether `/auth/setup` is pending, and any unverified checks.
