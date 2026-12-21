# Vercel deployment

Carta deploys to one Vercel project on a single origin using [vercel.json](../../../../vercel.json) and [build-vercel.mjs](../../../../scripts/build-vercel.mjs). `pnpm run build:vercel` emits `.vercel/output` with `apps/web/dist` served from static CDN and `apps/api` mounted at `/_api` on Node.js 24 with Fluid Compute.

During hosted Vercel builds (`VERCEL=1`), `pnpm run build:vercel` automatically runs idempotent PostgreSQL migrations when `DATABASE_URL` (or `DATABASE_URL_UNPOOLED`) is a PostgreSQL URL unless `CARTA_SKIP_BUILD_MIGRATE=1` is set. Build migrations prefer `DATABASE_URL_UNPOOLED` over pooled `DATABASE_URL` so PostgreSQL session advisory locks work with Neon's Vercel integration. Local runs without `VERCEL=1` skip migrations so offline builds stay clean.

## Select transport and link project

Follow the transport order from [carta-deploy](../SKILL.md#transport-resolution-order):

1. **Vercel platform integration or MCP tools.** Use the active Vercel integration to list or create the project, inspect deployments, manage environment variables, and trigger deploys. Do not ask the user to run `vercel login` when an active integration can perform the step.
2. **Vercel CLI.** Check `pnpm env:probe` (or `vercel whoami`). If unauthenticated and no integration is available, ask the user to run `vercel login`, then run `vercel link` when `.vercel/project.json` is missing.
3. **Git-connected Vercel project.** Push to the connected Git repository. Confirm Vercel Project Settings leave Framework Preset as `Other` and leave Build Command and Output Directory unoverridden so [vercel.json](../../../../vercel.json) controls the build.

## Database and storage provisioning

- **Neon PostgreSQL and Neon Object Storage (recommended single-provider setup).**
  1. Attach Neon to the Vercel project using the active Vercel or Neon integration, the Vercel Marketplace dashboard, or `vercel integration add neon` (supports `-e production -e preview` and `--name <db-name>`). Vercel injects pooled `DATABASE_URL` into the selected environments and enables preview branching.
  2. For asset flows, provision a Neon Object Storage bucket in the same Neon project (supported in `aws-us-east-1`, `aws-us-east-2`, `aws-eu-central-1`, and `aws-ap-southeast-1`) and create scoped S3 credentials via Neon integration or CLI (`neon credentials create --scope storage:read --scope storage:write --name <name>`). Map the branch S3 endpoint, bucket name, `token_id`, and `s3_secret_access_key` into `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, and `S3_SECRET_KEY`.
- **Alternative S3-compatible storage (for heavy media egress).** Neon shares 5 GB/month free public egress across Postgres and Object Storage. For higher file bandwidth, pair Neon Postgres with Vercel Marketplace Tigris or Cloudflare R2 (10 GB free, zero egress). Avoid Vercel Marketplace AWS S3 OIDC unless [s3.ts](../../../../apps/api/src/storage/s3.ts) is updated to use temporary OIDC credentials.

## Environment variables on Vercel

- Set missing variables (`DATABASE_URL`, `BETTER_AUTH_SECRET`, and `S3_*` when asset flows are enabled) in the target environment (`production` or `preview`) through the active Vercel integration, `vercel env add <NAME> <production|preview>`, or Vercel Project Settings.
- `BETTER_AUTH_URL` and `APP_ORIGIN` are optional on `*.vercel.app` deployments. [auth.ts](../../../../apps/api/src/routes/auth/auth.ts) automatically derives the origin from `VERCEL_PROJECT_PRODUCTION_URL` (production), `VERCEL_BRANCH_URL` (preview), and `VERCEL_URL`.
- Set `BETTER_AUTH_URL=https://<custom-domain>` and `APP_ORIGIN=https://<custom-domain>` when attaching a custom domain.

## Build and deploy

- **Integration or Git-connected deploy.** Confirm `pnpm run build:vercel` passes when local build execution is available, pause for explicit confirmation before Production, then deploy via the active Vercel integration or Git push. Vercel runs `pnpm run build:vercel` and applies PostgreSQL migrations automatically during the build.
- **CLI prebuilt deploy.** Run `pnpm run build:vercel` and confirm `.vercel/output/config.json`, `.vercel/output/static/index.html`, and `.vercel/output/functions/_api.func/vercel.mjs` exist. Run `DATABASE_URL="<postgres-url>" pnpm --filter @southneuhof/api db:migrate` against the target database (since prebuilt skips the hosted build step), pause for confirmation before Production, then deploy with `vercel deploy --prebuilt` (Preview) or `vercel deploy --prebuilt --prod` (Production).

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Build fails looking for `dist` or ignores `.vercel/output` | Vercel dashboard overrides `framework`, `buildCommand`, or `outputDirectory`. Clear overrides in Project Settings so [vercel.json](../../../../vercel.json) applies. |
| `Embedded PGlite is not allowed in production` | `DATABASE_URL` starts with `pglite://`. Replace with a PostgreSQL URL. |
| `Local file storage is not allowed in production` | `S3_ENDPOINT` starts with `local://`. Set `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, and `S3_SECRET_KEY` to an S3-compatible bucket. |
| Auth returns 403 or invalid origin on a custom domain | Set `BETTER_AUTH_URL=https://<domain>` and `APP_ORIGIN=https://<domain>` in Vercel env and redeploy. |
| Browser file upload fails with CORS error | Configure bucket CORS to allow `PUT` and `GET` from the deployed origin with `Content-Type`. |
