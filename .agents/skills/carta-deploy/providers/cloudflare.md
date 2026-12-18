# Cloudflare Workers deployment

Carta deploys to one Cloudflare Worker with Workers Static Assets on a single origin using [wrangler.jsonc](../../../../wrangler.jsonc) and [build-cloudflare.mjs](../../../../scripts/build-cloudflare.mjs). `pnpm run build:cloudflare` emits `.cloudflare/output` with `apps/web/dist` served from static edge (`not_found_handling: "single-page-application"`) and `apps/api` bundled into a single ESM file at `.cloudflare/output/worker/cloudflare.mjs` mounted at `/_api` via `run_worker_first`.

## CLI and Worker name

1. Run `npx wrangler whoami`. If unauthenticated, ask the user to run `npx wrangler login`.
2. Update `"name"` in [wrangler.jsonc](../../../../wrangler.jsonc) to a unique Worker name for the user's app before the first deploy.

## Database and storage on Cloudflare

- **Neon PostgreSQL + Neon Object Storage (default, no credit card required).** Provision a Neon project (`neon projects create`), copy the pooled PostgreSQL connection string into `DATABASE_URL`, and for asset flows create a Neon Object Storage bucket and scoped credentials (`neon credentials create --scope storage:read --scope storage:write --name <name>`).
- **Optional Cloudflare Hyperdrive.** To pool and cache database connections at Cloudflare's edge (100k queries/day free), run `npx wrangler hyperdrive create <name> --connection-string="<postgres-url>"` and add the `hyperdrive` binding with `"binding": "HYPERDRIVE"` in [wrangler.jsonc](../../../../wrangler.jsonc). [cloudflare.ts](../../../../apps/api/src/cloudflare.ts) prefers `env.HYPERDRIVE.connectionString` when bound and falls back to `DATABASE_URL`.
- **Optional Cloudflare R2 (for heavy media egress).** R2 offers 10 GB free storage with zero egress, but requires adding a payment method on file to activate. Automate bucket creation (`npx wrangler r2 bucket create <name>`) and CORS (`npx wrangler r2 bucket cors set <name> --file <cors.json>`), then collect the R2 S3 API token from the Cloudflare dashboard.

## Secrets and environment variables

- Set secrets on the Worker with `npx wrangler secret put <NAME>` (`DATABASE_URL`, `BETTER_AUTH_SECRET`, and `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` when asset flows are used).
- `BETTER_AUTH_URL` and `APP_ORIGIN` are optional on `*.workers.dev` and Workers Preview URLs. [auth.ts](../../../../apps/api/src/routes/auth/auth.ts) derives the origin from the served Worker request when running inside [cloudflare.ts](../../../../apps/api/src/cloudflare.ts).
- Set `BETTER_AUTH_URL=https://<custom-domain>` and `APP_ORIGIN=https://<custom-domain>` in `wrangler.jsonc` `vars` (or via secrets) when attaching a custom domain or external web origin.

## Build and deploy

- **CLI deploy.** Run `pnpm run build:cloudflare` locally to confirm `.cloudflare/output/static/index.html` and `.cloudflare/output/worker/cloudflare.mjs` build cleanly. Pause for user confirmation before deploying to production, then run `npx wrangler deploy` (`build.command` in [wrangler.jsonc](../../../../wrangler.jsonc) also runs `pnpm run build:cloudflare` automatically).
- **Git-connected Cloudflare Workers Builds.** Connect the repository in the Cloudflare dashboard with Deploy command `npx wrangler deploy` (no separate build command needed because `wrangler.jsonc` runs `pnpm run build:cloudflare`).

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `Error 1102: Worker exceeded resource limits` during login or sign-up | Workers Free caps active CPU at 10 ms per request, which scrypt password hashing can exceed. Upgrade to Workers Paid (\$5/month, up to 30s to 5m CPU) for password-auth workloads under load. |
| `Embedded PGlite is not allowed in production` | `DATABASE_URL` starts with `pglite://`. Replace with a PostgreSQL URL or bind `HYPERDRIVE`. |
| `Local file storage is not allowed in production` | `S3_ENDPOINT` starts with `local://`. Set `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, and `S3_SECRET_KEY` to an S3-compatible bucket. |
| `Cannot perform I/O on behalf of a different request` | Request-scoped database connections must run through [cloudflare.ts](../../../../apps/api/src/cloudflare.ts) (`runWithRequestDb`). Confirm `main` in [wrangler.jsonc](../../../../wrangler.jsonc) points to `.cloudflare/output/worker/cloudflare.mjs`. |
| Auth returns 403 or invalid origin on a custom domain | Set `BETTER_AUTH_URL=https://<domain>` and `APP_ORIGIN=https://<domain>` on the Worker and redeploy. |
| Browser file upload fails with CORS error | Neon Object Storage allows browser presigned `PUT` by default; for R2 or other S3 providers, configure bucket CORS for the deployed origin with `PUT`, `GET`, and `Content-Type`. |
