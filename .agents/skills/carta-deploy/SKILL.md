---
name: carta-deploy
description: Deploy a Carta app to a hosting provider (Vercel or Cloudflare Workers) using connected platform integrations, CLIs, or Git-connected builds, wire PostgreSQL and S3-compatible storage, run migrations, and verify the live deployment.
---

# Deploy Carta

Deploy a Carta app by choosing the lowest-friction authenticated transport, loading the matching provider guide, wiring PostgreSQL and S3-compatible storage, ensuring migrations run, and verifying the live deployment.

## Transport resolution order

For every external operation (repository, hosting, environment variables, database, object storage, and logs), pick the first available transport:

1. **Connected platform integration or MCP tool.** Inspect active tools in the session first (such as Vercel, Cloudflare, Neon, Supabase, or GitHub integrations). If an integration is already authenticated, use it directly. Do not install a CLI, ask the user to log into a CLI, or ask the user to paste tokens when an active integration handles the step.
2. **Authenticated CLI in the shell.** Run `pnpm env:probe` once to check Node, pnpm, Git, Playwright, and which CLIs (`gh`, `vercel`, `wrangler`, `neon`) are installed and authenticated. Use an authenticated CLI when no platform integration covers the provider. Ask the user to authenticate a CLI only when the session has interactive shell access and no integration or Git-connected path is available.
3. **Git-connected deploy or guided dashboard step.** When neither an integration nor an authenticated CLI is available (such as a network-restricted sandbox), push changes to the linked Git repository for provider-managed builds, or give one short step at a time using exact dashboard button labels.

## Providers

Read the provider guide before running provider operations.

| Provider | Support | Reference |
|---|---|---|
| Vercel | Single same-origin project (`apps/web` static CDN and `apps/api` mounted at `/_api` on Node.js 24 Fluid Compute) | [providers/vercel.md](providers/vercel.md) |
| Cloudflare Workers | Single same-origin Worker (`apps/web` Workers Static Assets and `apps/api` mounted at `/_api` with per-request PostgreSQL or Hyperdrive) | [providers/cloudflare.md](providers/cloudflare.md) |

## Shared environment contract

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL URL. Embedded `pglite://` throws in production. Hosted build migrations prefer `DATABASE_URL_UNPOOLED` or `POSTGRES_URL_NON_POOLING` when present so PostgreSQL session advisory locks run on a direct connection. |
| `BETTER_AUTH_SECRET` | Yes | At least 32 random characters (`openssl rand -base64 32`). |
| `S3_ENDPOINT` | For asset flows | S3-compatible endpoint URL. Local `local://` throws in production. [s3.ts](../../../apps/api/src/storage/s3.ts) loads storage lazily and uses path-style SigV4 `us-east-1` signing (works with Neon Object Storage, Cloudflare R2, Tigris, MinIO, and AWS S3 `us-east-1`). |
| `S3_BUCKET` | For asset flows | Bucket name for uploads. |
| `S3_ACCESS_KEY` | For asset flows | S3 access key ID. |
| `S3_SECRET_KEY` | For asset flows | S3 secret access key. |
| `BETTER_AUTH_URL` | Provider-dependent | Public API origin. Check the provider guide for automatic origin defaults. |
| `APP_ORIGIN` | Provider-dependent | Comma-separated trusted web origins. Required for custom domains or split-origin deploys. |
| `CARTA_ADMIN_EMAIL` / `CARTA_ADMIN_PASSWORD` | Optional scripted seed | Used only when seeding an empty database via CLI `db:seed`. Not required when using the first-run web setup flow at `/auth/setup`. |
| `CARTA_BUILD_MIGRATE` / `CARTA_SKIP_BUILD_MIGRATE` | Optional | Set `CARTA_BUILD_MIGRATE=1` to run PostgreSQL migrations during custom CI builds. Set `CARTA_SKIP_BUILD_MIGRATE=1` to disable automatic hosted-build migrations. |

## Database and storage provisioning

Use existing PostgreSQL and S3-compatible storage when provided, or provision defaults (Neon) when the user has no preference.

- **Neon (PostgreSQL and Object Storage, default single-provider option, no credit card required).** Neon provides serverless PostgreSQL and S3-compatible Neon Object Storage (5 GB free per project, path-style `us-east-1` compatible with [s3.ts](../../../apps/api/src/storage/s3.ts), default CORS enabled, copy-on-write branching). Provision through an active Neon or hosting-marketplace integration first, falling back to the `neon` CLI (`neon credentials create --scope storage:read --scope storage:write --name <name>`). Map the endpoint, bucket, `token_id` (`S3_ACCESS_KEY`), and `s3_secret_access_key` (`S3_SECRET_KEY`). Neon shares 5 GB/month free egress across Postgres and Object Storage; for heavy media egress, pair Neon Postgres with Cloudflare R2 (10 GB free, zero egress, requires payment method on file).
- **Existing PostgreSQL.** Reject any `DATABASE_URL` starting with `pglite://`.
- **Other S3-compatible buckets.** Reject any `S3_ENDPOINT` starting with `local://`. Skip until needed if the app does not use file or asset uploads. For Cloudflare R2, create the bucket and CORS policy via Cloudflare integration or `wrangler`, then collect `S3_ACCESS_KEY` and `S3_SECRET_KEY` without echoing secrets into logs or files.

## Deploy workflow

Run steps in order. Pause for explicit user confirmation before migrating a live production database from the shell or deploying to Production.

1. **Inspect available tools and environment.** Check active platform integrations first, then run `pnpm env:probe` if shell operations are needed. Use the active integration or confirm the hosting provider, target environment (Preview or Production), and database or storage preferences when unclear. Read `providers/<provider>.md`.
2. **Connect project.** Link or create the provider project using the highest-priority transport (platform integration, authenticated CLI, or Git repository connection). Do not require a Git repository when a platform integration or CLI can deploy directly. Offer Git persistence after deployment if the user wants to keep iterating across sessions.
3. **Wire database, storage, and secrets.** Provision or connect `DATABASE_URL`, generate `BETTER_AUTH_SECRET` if absent, and wire `S3_*` when asset flows are enabled. Store environment variables directly in the target provider environment through the integration, CLI, or provider dashboard.
4. **Build, migrate, and deploy.**
   - **Hosted provider build (integration or Git-connected).** `pnpm run build:vercel` and `pnpm run build:cloudflare` automatically run idempotent PostgreSQL migrations during hosted builds (`VERCEL=1`, `WORKERS_CI=1`, or `CF_PAGES=1`) when `DATABASE_URL` is a PostgreSQL URL, unless `CARTA_SKIP_BUILD_MIGRATE=1` is set. Migrations use a PostgreSQL advisory lock so concurrent builds do not collide. Pause for confirmation before a Production deploy, then trigger the deploy through the integration or Git push.
   - **Local prebuilt or CLI deploy.** Run the provider's local build command and confirm build artifacts exist. When deploying directly from a shell that can reach PostgreSQL (or when `CARTA_SKIP_BUILD_MIGRATE=1` is set), run migrations against the target database before promoting traffic:
     ```sh
     DATABASE_URL="<postgres-url>" pnpm --filter @southneuhof/api db:migrate
     ```
     Pause for explicit confirmation before migrating a live production database or deploying to Production, then deploy.
5. **Initialize the first administrator.** On an empty database, opening the deployed app automatically redirects to `/auth/setup` to create the first administrator account, seed permissions and the `administrator` role, and lock the setup route permanently. For scripted or headless provisioning instead of `/auth/setup`, run `db:seed` once:
   ```sh
   DATABASE_URL="<postgres-url>" BETTER_AUTH_SECRET="<secret>" BETTER_AUTH_URL="<url>" CARTA_ADMIN_EMAIL="<email>" CARTA_ADMIN_PASSWORD="<password>" pnpm --filter @southneuhof/api db:seed
   ```
6. **Verify live endpoints.** Check the returned deployment URL (via integration tool or HTTP request when network access allows):
   - `GET <url>/_api/health` returns HTTP `200`.
   - `GET <url>/_api/openapi.json` returns HTTP `200` JSON.
   - `GET <url>/_api/setup/status` returns HTTP `200` JSON (`{"needsSetup": true}` on a fresh database, `{"needsSetup": false}` after initialization).
   - `GET <url>/` returns HTTP `200` HTML.
   - Report the live URL, whether first-run setup at `/auth/setup` is pending, and any unverified checks (such as restricted outbound network in a sandbox or presigned browser `PUT` uploads against bucket CORS).
