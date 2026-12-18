# Vercel deployment

Carta deploys to one Vercel project on a single origin using [vercel.json](../../../../vercel.json) and [build-vercel.mjs](../../../../scripts/build-vercel.mjs). `pnpm run build:vercel` emits `.vercel/output` with `apps/web/dist` served from static CDN and `apps/api` mounted at `/_api` on Node.js 24 with Fluid Compute.

## CLI and project link

1. Run `vercel whoami`. If unauthenticated, ask the user to run `vercel login`.
2. Run `vercel link` when `.vercel/project.json` is missing.

## Automated provisioning on Vercel

- **Neon PostgreSQL + Neon Object Storage (recommended single-provider setup).**
  1. Run `vercel integration add neon` (supports `-e production -e preview` and `--name <db-name>`). Vercel injects pooled `DATABASE_URL` into the selected environments and enables preview branching. Pull values locally for migration with `vercel env pull`.
  2. For asset flows, provision a Neon Object Storage bucket in the same Neon project (supported in `aws-us-east-1`, `aws-us-east-2`, `aws-eu-central-1`, and `aws-ap-southeast-1`) and create scoped S3 credentials from the CLI (`neon credentials create --scope storage:read --scope storage:write --name <name>`). Map the branch S3 endpoint, bucket name, `token_id`, and `s3_secret_access_key` into `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, and `S3_SECRET_KEY`.
- **Alternative S3-compatible storage (for heavy media egress).** Neon's free tier shares 5 GB/month public egress across Postgres and Object Storage. For higher file bandwidth, pair Neon Postgres with Vercel Marketplace **Tigris** or **Cloudflare R2** (10 GB free, zero egress). Avoid Vercel Marketplace AWS S3 OIDC unless [s3.ts](../../../../apps/api/src/storage/s3.ts) is updated to use temporary OIDC credentials.

## Environment variables on Vercel

- Check existing variables with `vercel env ls` and add missing ones with `vercel env add <NAME> <production|preview>`.
- `BETTER_AUTH_URL` and `APP_ORIGIN` are optional on `*.vercel.app` deployments. [auth.ts](../../../../apps/api/src/routes/auth/auth.ts) automatically derives the origin from `VERCEL_PROJECT_PRODUCTION_URL` (production), `VERCEL_BRANCH_URL` (preview), and `VERCEL_URL`.
- Set `BETTER_AUTH_URL=https://<custom-domain>` and `APP_ORIGIN=https://<custom-domain>` when attaching a custom domain.

## Build and deploy

- **CLI prebuilt deploy.** Run `pnpm run build:vercel`. Confirm `.vercel/output/config.json`, `.vercel/output/static/index.html`, and `.vercel/output/functions/_api.func/vercel.mjs` exist. Deploy with `vercel deploy --prebuilt` (Preview) or `vercel deploy --prebuilt --prod` (Production).
- **Git-connected deploy.** Verify `pnpm run build:vercel` locally, then push the branch. Confirm Vercel Project Settings leave Framework Preset as `Other` and leave Build Command and Output Directory unoverridden so [vercel.json](../../../../vercel.json) controls the build.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Build fails looking for `dist` or ignores `.vercel/output` | Vercel dashboard overrides `framework`, `buildCommand`, or `outputDirectory`. Clear overrides in Project Settings so [vercel.json](../../../../vercel.json) applies. |
| `Embedded PGlite is not allowed in production` | `DATABASE_URL` starts with `pglite://`. Replace with a PostgreSQL URL. |
| `Local file storage is not allowed in production` | `S3_ENDPOINT` starts with `local://`. Set `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, and `S3_SECRET_KEY` to an S3-compatible bucket. |
| Auth returns 403 or invalid origin on a custom domain | Set `BETTER_AUTH_URL=https://<domain>` and `APP_ORIGIN=https://<domain>` in Vercel env and redeploy. |
| Browser file upload fails with CORS error | Configure bucket CORS to allow `PUT` and `GET` from the deployed origin with `Content-Type`. |
