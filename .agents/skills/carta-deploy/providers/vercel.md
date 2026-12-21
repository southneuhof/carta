# Vercel deployment

Carta deploys to one same-origin Vercel project via [vercel.json](../../../../vercel.json) and [build-vercel.mjs](../../../../scripts/build-vercel.mjs). `pnpm run build:vercel` emits `.vercel/output` with `apps/web/dist` on static CDN and `apps/api` at `/_api` on Node.js 24 Fluid Compute.

## Project link and build settings

- **Integration or CLI.** Link via the active Vercel integration or `vercel login` and `vercel link` when `.vercel/project.json` is missing.
- **Git-connected builds.** Leave Framework Preset as `Other` and leave Build Command and Output Directory unoverridden in Project Settings so [vercel.json](../../../../vercel.json) controls the build.

## Database, storage, and env vars

- **Neon (recommended).** Attach via Vercel or Neon integration, Vercel Marketplace, or `vercel integration add neon` (`-e production -e preview`). Vercel injects `DATABASE_URL` and `DATABASE_URL_UNPOOLED` (used automatically for hosted build migrations). For asset flows, create a Neon Object Storage bucket (`aws-us-east-1`, `aws-us-east-2`, `aws-eu-central-1`, or `aws-ap-southeast-1`) and scoped S3 credentials.
- **Alternative S3 storage.** Pair Neon Postgres with Vercel Marketplace Tigris or Cloudflare R2 for heavy egress. Avoid Vercel Marketplace AWS S3 OIDC unless [s3.ts](../../../../apps/api/src/storage/s3.ts) supports OIDC credentials.
- **Env vars.** Sync `DATABASE_URL`, `BETTER_AUTH_SECRET`, and needed `S3_*` via integration, `vercel env add <NAME> <production|preview>`, or Project Settings.
- **Origins.** `BETTER_AUTH_URL` and `APP_ORIGIN` are optional on `*.vercel.app` ([auth.ts](../../../../apps/api/src/routes/auth/auth.ts) derives them from `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_BRANCH_URL`, and `VERCEL_URL`). Set both to `https://<custom-domain>` for custom domains.

## Deploy

- **Hosted build.** Trigger deployment via Vercel integration or Git push.
- **CLI prebuilt.** Run `pnpm run build:vercel`, confirm `.vercel/output/config.json`, `.vercel/output/static/index.html`, and `.vercel/output/functions/_api.func/vercel.mjs` exist, run `db:migrate`, then run `vercel deploy --prebuilt` (Preview) or `vercel deploy --prebuilt --prod` (Production).

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Build looks for `dist` or ignores `.vercel/output` | Clear `framework`, `buildCommand`, and `outputDirectory` overrides in Vercel Project Settings. |
| `Embedded PGlite is not allowed in production` | Replace `pglite://` `DATABASE_URL` with a PostgreSQL URL. |
| `Local file storage is not allowed in production` | Replace `local://` `S3_ENDPOINT` with an S3-compatible bucket and credentials. |
| Auth returns 403 or invalid origin on a custom domain | Set `BETTER_AUTH_URL` and `APP_ORIGIN` to `https://<domain>` and redeploy. |
| Browser file upload fails with CORS error | Allow `PUT` and `GET` with `Content-Type` from the deployed origin in bucket CORS. |
