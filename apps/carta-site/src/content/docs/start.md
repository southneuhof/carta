---
title: Get started
description: Create a Carta project, configure local services, and launch the starter app with your coding agent.
---
Carta is a TypeScript application workspace designed for coding agents. It pairs a Hono and Drizzle PostgreSQL API with a Vue web app, backed by repository rules in `AGENTS.md`, `CONTEXT.md`, and `.agents/skills/`.

You describe the business rules your users need. Your coding agent drafts a design, builds the database, API, and pages after you approve the design, and verifies the result.

## Prerequisites

Install these tools before you create a project:

- Node.js 24 or newer
- Git
- PostgreSQL running locally
- pnpm matching the `packageManager` field in `package.json`

Start an S3-compatible object store such as MinIO if your application uploads files.

## Create a project

Run `create-carta-app` to scaffold a workspace with the full Carta history.

```sh
npx --yes create-carta-app@latest my-app
cd my-app
```

Pass `--remote <private-repo-url>` to point `origin` at your private repository. If you cloned an existing checkout instead, run `pnpm install` from the workspace root.

## Configure local services

Open `my-app` in your coding agent from the repository root so the agent loads `AGENTS.md` and `.agents/skills/`. Send this prompt to create missing local environment files without touching your databases.

```text
Read AGENTS.md and inspect this workspace.
Run pnpm setup:local to create any missing .env files from templates.
Tell me which values I need to fill in for PostgreSQL, auth, ports, and storage.
Do not print secrets, and stop before running migrations or seeds.
```

`pnpm setup:local` creates any missing files from their templates without overwriting existing ones. Edit these four files with your local values:

| File | Purpose |
| --- | --- |
| `apps/api/.env` | API port, `APP_ORIGIN`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, administrator credentials, and S3 settings |
| `apps/web/.env` | `WEB_PORT` and `VITE_API_URL` |
| `apps/api/.env.test` | Isolated PostgreSQL database for Vitest API tests |
| `apps/api/.env.e2e` | Isolated PostgreSQL database and storage bucket for browser tests |

Use separate databases for development, API tests, and browser tests. Keep `API_PORT`, `BETTER_AUTH_URL`, `APP_ORIGIN`, `WEB_PORT`, and `VITE_API_URL` aligned on the same local ports.

## Check readiness and start the app

Verify that your environment files, ports, and local databases pass preflight before you migrate data.

```text
Run pnpm module:preflight -- --needs api,web,test,browser.
If any check fails, list the exact setting or service I need to fix.
If all checks pass, migrate and seed the development database, start Carta, and give me the local sign-in URL.
```

Add `storage` to `--needs` when you configure S3 or MinIO uploads.

To run those setup commands directly in your terminal, execute these commands from the workspace root:

```sh
pnpm module:preflight -- --needs api,web,test,browser
pnpm --filter @southneuhof/api db:migrate
pnpm --filter @southneuhof/api db:seed
pnpm dev
```

`db:seed` creates the initial administrator account from `CARTA_ADMIN_EMAIL` and `CARTA_ADMIN_PASSWORD` in `apps/api/.env`.

## Sign in to the starter app

Open the web URL printed by `pnpm dev` (default `http://localhost:5181`). Sign in with the administrator email and password you set in `apps/api/.env`.

You see the starter dashboard and the **Settings** section containing **Users**, **Roles**, and **Permissions**. Your project owns this starter code, so you can keep, extend, or replace it as you build your application.

Next, walk through the agent workflow in [Build your first module](/docs/build-a-module/).
