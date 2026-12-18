---
name: carta-deploy
description: Deploy a Carta app to a hosting provider (Vercel or Cloudflare Workers), provision or connect PostgreSQL and S3-compatible storage, run production migrations, and verify the live deployment.
---

# Deploy Carta

Deploy a Carta app by loading the matching provider guide below, wiring PostgreSQL and S3-compatible storage, running migrations, and verifying the live deployment.

## Providers

Read the provider file before running any provider commands.

| Provider | Support | Reference |
|---|---|---|
| Vercel | Single same-origin project (`apps/web` static CDN + `apps/api` mounted at `/_api` on Node.js 24 Fluid Compute) | [providers/vercel.md](providers/vercel.md) |
| Cloudflare Workers | Single same-origin Worker (`apps/web` Workers Static Assets + `apps/api` mounted at `/_api` with per-request PostgreSQL or Hyperdrive) | [providers/cloudflare.md](providers/cloudflare.md) |

## Shared environment contract

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL URL. Embedded `pglite://` throws in production. |
| `BETTER_AUTH_SECRET` | Yes | At least 32 random characters (`openssl rand -base64 32`). |
| `S3_ENDPOINT` | For asset flows | S3-compatible endpoint URL. Local `local://` throws in production. [s3.ts](../../../apps/api/src/storage/s3.ts) loads storage lazily and uses path-style SigV4 `us-east-1` signing (works with Neon Object Storage, Cloudflare R2, Tigris, MinIO, and AWS S3 `us-east-1`). |
| `S3_BUCKET` | For asset flows | Bucket name for uploads. |
| `S3_ACCESS_KEY` | For asset flows | S3 access key ID. |
| `S3_SECRET_KEY` | For asset flows | S3 secret access key. |
| `BETTER_AUTH_URL` | Provider-dependent | Public API origin. Check the provider guide for automatic origin defaults. |
| `APP_ORIGIN` | Provider-dependent | Comma-separated trusted web origins. Required for custom domains or split-origin deploys. |
| `CARTA_ADMIN_EMAIL` / `CARTA_ADMIN_PASSWORD` | Initial seed only | Used once when running `db:seed` on an empty database. Do not store in runtime env unless needed. |

## Database and storage provisioning

Ask the user once whether they already have PostgreSQL and an S3-compatible bucket or want you to provision them.

- **Neon (PostgreSQL + Object Storage, default single-provider option, no credit card required).** Neon provides both serverless PostgreSQL and S3-compatible Neon Object Storage (5 GB free per project, path-style `us-east-1` compatible with [s3.ts](../../../apps/api/src/storage/s3.ts), default CORS enabled, copy-on-write branching with the database). Provision Postgres via the provider integration or `neon` CLI, create a bucket, create scoped storage credentials with `neon credentials create --scope storage:read --scope storage:write --name <name>`, and map the endpoint, bucket, `token_id` (`S3_ACCESS_KEY`), and `s3_secret_access_key` (`S3_SECRET_KEY`). Note Neon's 5 GB/month free egress is shared between Postgres and Object Storage; for heavy media egress, pair Neon Postgres with Cloudflare R2 (10 GB free, zero egress, requires payment method on file).
- **Existing PostgreSQL.** Reject any `DATABASE_URL` starting with `pglite://`.
- **Other S3-compatible buckets.** Reject any `S3_ENDPOINT` starting with `local://`. Skip until needed if the app does not use file or asset uploads. For Cloudflare R2, automate bucket creation (`npx wrangler r2 bucket create <name>`) and CORS (`npx wrangler r2 bucket cors set <name> --file <cors.json>`), then guide the user through the one-time Cloudflare Dashboard R2 S3 API token step to collect `S3_ACCESS_KEY` and `S3_SECRET_KEY` without echoing secrets into logs or files.

## Deploy workflow

Run steps in order. Pause for user confirmation before migrating a live database or deploying to Production.

1. **Select provider and target.** Confirm the hosting provider, target environment (Preview or Production), and whether PostgreSQL and object storage are existing or new. Read `providers/<provider>.md`.
2. **Verify CLI and project link.** Follow the provider guide to check CLI authentication and link the workspace.
3. **Wire database, storage, and secrets.** Provision or collect `DATABASE_URL`, generate `BETTER_AUTH_SECRET` if absent, and collect or provision `S3_*` when asset flows are enabled. Sync environment variables to the target environment.
4. **Migrate and seed PostgreSQL.** Run migrations from the local shell against the target PostgreSQL URL:
   ```sh
   DATABASE_URL="<postgres-url>" pnpm --filter @southneuhof/api db:migrate
   ```
   On a brand-new empty database only, run the initial admin seed once:
   ```sh
   DATABASE_URL="<postgres-url>" BETTER_AUTH_SECRET="<secret>" BETTER_AUTH_URL="<url>" CARTA_ADMIN_EMAIL="<email>" CARTA_ADMIN_PASSWORD="<password>" pnpm --filter @southneuhof/api db:seed
   ```
5. **Build and deploy.** Run the provider's local build command, confirm the build artifacts exist, pause for explicit confirmation before a Production deploy, then deploy.
6. **Verify live endpoints.** Check the returned deployment URL:
   - `GET <url>/_api/health` returns HTTP `200`.
   - `GET <url>/_api/openapi.json` returns HTTP `200` JSON.
   - `GET <url>/` returns HTTP `200` HTML.
   - Report the live URL and any unverified flows (such as presigned browser `PUT` uploads against bucket CORS).
