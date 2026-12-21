# Cloudflare Workers deployment

Carta deploys to one same-origin Cloudflare Worker with Workers Static Assets via [wrangler.jsonc](../../../../wrangler.jsonc) and [build-cloudflare.mjs](../../../../scripts/build-cloudflare.mjs). `pnpm run build:cloudflare` builds `apps/web/dist` (SPA fallback) and bundles `apps/api` into `apps/api/dist/cloudflare.mjs` mounted at `/_api` via `run_worker_first`.

## Worker name and project setup

- Update `"name"` in [wrangler.jsonc](../../../../wrangler.jsonc) to a unique Worker name before the first deploy.
- **Integration or CLI.** Authenticate via the active Cloudflare integration or `npx wrangler login`.
- **Git-connected Workers Builds.** Set Deploy command to `npx wrangler deploy` (no separate build command needed because [wrangler.jsonc](../../../../wrangler.jsonc) runs `pnpm run build:cloudflare`).

## Database, storage, and secrets

- **Neon (default).** Provision a Neon project via integration or `neon projects create`, copy the pooled PostgreSQL URL to `DATABASE_URL`, and optionally create a Neon Object Storage bucket and scoped S3 credentials.
- **Optional Hyperdrive.** Create a config via integration or `npx wrangler hyperdrive create <name> --connection-string="<postgres-url>"` and bind `"binding": "HYPERDRIVE"` in [wrangler.jsonc](../../../../wrangler.jsonc). [cloudflare.ts](../../../../apps/api/src/cloudflare.ts) prefers `env.HYPERDRIVE.connectionString` over `DATABASE_URL`.
- **Optional Cloudflare R2.** Create the bucket and CORS policy via integration or `npx wrangler r2 bucket create` / `cors set`, then collect the R2 S3 API token from the Cloudflare dashboard.
- **Secrets.** Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, and needed `S3_*` via integration, `npx wrangler secret put <NAME>`, or Workers Settings. For automatic migrations in Workers Builds, also expose `DATABASE_URL` (or `DATABASE_URL_UNPOOLED`) as a build variable.
- **Origins.** `BETTER_AUTH_URL` and `APP_ORIGIN` are optional on `*.workers.dev` and preview URLs ([auth.ts](../../../../apps/api/src/routes/auth/auth.ts) derives the origin from the request in [cloudflare.ts](../../../../apps/api/src/cloudflare.ts)). Set both in `wrangler.jsonc` `vars` (or secrets) for custom domains.

## Deploy

- **Hosted build.** Trigger deployment via Cloudflare integration or Git push.
- **CLI deploy.** Run `pnpm run build:cloudflare`, confirm `apps/web/dist/index.html` and `apps/api/dist/cloudflare.mjs` exist, run `db:migrate`, then run `npx wrangler deploy`.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `Error 1102: Worker exceeded resource limits` during auth | Workers Free caps active CPU at 10 ms, which scrypt can exceed. Upgrade to Workers Paid ($5/month). |
| `Embedded PGlite is not allowed in production` | Replace `pglite://` `DATABASE_URL` with a PostgreSQL URL or bind `HYPERDRIVE`. |
| `Local file storage is not allowed in production` | Replace `local://` `S3_ENDPOINT` with an S3-compatible bucket and credentials. |
| `Cannot perform I/O on behalf of a different request` | Route requests through [cloudflare.ts](../../../../apps/api/src/cloudflare.ts) (`runWithRequestDb`) and verify `main` points to `apps/api/dist/cloudflare.mjs`. |
| Auth returns 403 or invalid origin on a custom domain | Set `BETTER_AUTH_URL` and `APP_ORIGIN` to `https://<domain>` and redeploy. |
| Browser file upload fails with CORS error | Configure bucket CORS for the deployed origin with `PUT`, `GET`, and `Content-Type` (Neon Object Storage enables this by default). |
