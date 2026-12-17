---
title: Commands and workspace
description: Reference for Carta workspace commands, directory ownership, agent skills, environment files, and starter routes.
---
Use this page as a lookup table for root scripts, workspace directories, `.agents/skills/` routing, environment files, and starter API routes.

## Root workspace commands

Run these commands from the repository root:

| Command | Purpose |
| --- | --- |
| `pnpm setup:local` | Create missing `.env` files from templates without overwriting existing files |
| `pnpm module:preflight -- --needs api,web,test,browser,storage` | Verify local config files, ports, databases, browser binary, and S3 bucket |
| `pnpm dev` | Start the API and web development servers together |
| `pnpm dev:api` | Start only the API development server |
| `pnpm dev:web` | Start only the web development server |
| `pnpm module:sync` | Rebuild `apps/api/.carta/openapi.json` and regenerate web API and route types |
| `pnpm module:sync --db` | Migrate and seed dev and test databases, then sync OpenAPI and web types |
| `pnpm module:sync --generate <name>` | Generate a Drizzle migration, migrate and seed dev and test databases, and sync contracts |
| `pnpm verify:module` | Run the full module verification gate across lint, types, architecture checks, and tests |
| `pnpm verify:module --scope api --fast` | Run fast lint and type checks for `apps/api` during edits |
| `pnpm verify:module --scope web --fast` | Run fast lint and type checks for `apps/web` during edits |
| `pnpm verify:ui --config <path.json>` | Run Playwright browser proof and write `report.json` and `contact-sheet.png` |
| `pnpm test` | Run architecture tests and workspace unit and API tests |
| `pnpm type-check` | Run TypeScript checks across workspace packages and apps |
| `pnpm lint` | Run workspace linters |
| `pnpm format` | Format `apps/web` with Oxfmt |
| `pnpm packages:status` | Show subtree sources and branches for `packages/*` without changing remotes |
| `pnpm carta:update` | Pull upstream `packages/*` subtrees, install dependencies, and run type checks and tests |
| `pnpm skills:add <name>` | Install one skill from `southneuhof/skills` into `.agents/skills/` |
| `pnpm skills:update` | Update tracked skills |

To create and boot a new workspace manually from your terminal instead of using the setup prompt in [Get started](/docs/):

```sh
npx --yes create-carta-app@latest my-app
cd my-app
pnpm setup:local
pnpm module:preflight -- --needs api,web,test
pnpm --filter @southneuhof/api db:migrate
pnpm --filter @southneuhof/api db:seed
pnpm dev
```

Pass `--remote <private-repo-url>` to `create-carta-app` to point `origin` at your private repository.

## Package database and contract commands

Run these filtered commands from the repository root when working directly on the API or web app:

| Command | Purpose |
| --- | --- |
| `pnpm --filter @southneuhof/api db:migrate` | Apply migrations to the development database |
| `pnpm --filter @southneuhof/api db:seed` | Seed the development database and administrator user |
| `pnpm --filter @southneuhof/api db:refresh` | Reset, migrate, and reseed the development database |
| `pnpm --filter @southneuhof/api db:refresh:test` | Reset, migrate, and reseed the isolated Vitest database |
| `pnpm --filter @southneuhof/api contract:build` | Compile `apps/api/.carta/openapi.json` |
| `pnpm --filter @southneuhof/api routes:build` | Generate `.sprindle/routes.ts` and `.sprindle/types/` |
| `pnpm --filter @southneuhof/framework-web api:sync` | Generate web API client types, Zod schemas, and permissions from OpenAPI |
| `pnpm --filter @southneuhof/framework-web build` | Sync the API contract, type-check, and build the production web bundle |

## Workspace layout

| Path | Owner | Contents |
| --- | --- | --- |
| `AGENTS.md` | Project and Carta | Top-level rules and skill triggers read by coding agents |
| `CONTEXT.md` | Your project | Shared business glossary and domain terms |
| `DESIGN.md` | Project and Carta | Visual layout, spacing, and UI copy rules for `apps/web` |
| `plans/` | Your project | Approved module designs at `plans/<module>/design.md` |
| `.agents/skills/` | Skills | Agent playbooks for design, API, web, forms, verification, and audits |
| `.local/db/` | Local machine | Default embedded PGlite database directories created on local setup |
| `apps/api` | Your project | Hono, Sprindle, Drizzle, and Better Auth backend |
| `apps/web` | Your project | Vue 3, Vite, Pinia, Vue Router, and Loom frontend |
| `packages/sprindle` | Carta subtree | Backend file routing, scopes, entities, and OpenAPI compiler |
| `packages/loom` | Carta subtree | Vue resources, views, forms, tables, filters, and inputs |
| `packages/spool` | Carta subtree | Browser print PDF and Excel XLSX exports |
| `docs/` | Project and Carta | Wire protocol, routing, web architecture, framework sync, and ADRs |

## Agent skills and manual fallback

Carta stores workflow playbooks under `.agents/skills/<name>/SKILL.md`. When your agent opens the workspace root, `AGENTS.md` routes tasks to the matching skill automatically.

| Skill | Role in automatic routing |
| --- | --- |
| `carta-build-module` | Main router for building, extending, fixing, or reviewing a module across database, API, and web. Loads the specialist skills below as needed. |
| `carta-design` | Surveys existing behavior, drafts or revises `plans/<module>/design.md`, updates `CONTEXT.md`, and records ADRs |
| `carta-api` | Guides Drizzle tables, Zod schemas, Sprindle routes, permissions, and transactions in `apps/api` |
| `carta-web` | Guides Loom resources, list and detail views, filters, dialogs, routes, and navigation in `apps/web` |
| `carta-forms` | Guides form fields, validation schemas, lookup pickers, editable table rows, and file uploads |
| `carta-verify` | Selects test proof, gates test quality, and runs module and browser checks |
| `carta-framework-audit` | Audits `packages/sprindle` or `packages/loom` against the framework quality profile |
| `writing-for-agents` | Guides edits to `AGENTS.md` or skill files |

If your coding agent does not auto-discover `.agents/skills/`, point it at `AGENTS.md` and the router skill directly:

```text
Read AGENTS.md and .agents/skills/carta-build-module/SKILL.md.
Review the Suppliers module against plans/suppliers/design.md and report any gaps with file paths.
Do not edit any files.
```

In agents that support explicit skill invocation, you can also name `$carta-build-module` or another skill directly.

Install one skill or update tracked skills from `southneuhof/skills`:

```sh
pnpm skills:add carta-build-module
pnpm skills:update
```

Review `git diff` after running `pnpm skills:update` so you keep local project edits. Update framework packages separately using [Configure, deploy, and update](/docs/guides/configure-and-deploy/).

## Environment files

| File | Required settings | Default local database URL |
| --- | --- | --- |
| `apps/api/.env` | `API_PORT`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APP_ORIGIN`, `CARTA_ADMIN_EMAIL`, `CARTA_ADMIN_PASSWORD`, plus `S3_*` variables for file uploads | `pglite://.local/db/dev` |
| `apps/web/.env` | `WEB_PORT`, `VITE_API_URL` | None |
| `apps/api/.env.test` | Isolated `DATABASE_URL` for Vitest API tests | `pglite://.local/db/test` |
| `apps/api/.env.e2e` | Isolated `DATABASE_URL` and optional S3 overrides for E2E runs | `pglite://.local/db/e2e` |

To use a PostgreSQL server instead of embedded PGlite, set `DATABASE_URL` to a `postgresql://` connection string, for example `postgresql://postgres:postgres@localhost:5432/carta` in `apps/api/.env`, `postgresql://postgres:postgres@localhost:5432/carta_api_test` in `apps/api/.env.test`, and `postgresql://postgres:postgres@localhost:5432/carta_e2e` in `apps/api/.env.e2e`. Production builds and `NODE_ENV=production` require a `postgresql://` URL.

## Starter API routes

All routes under `apps/api/src/routes/(authenticated)/` require a valid Better Auth session cookie. Open `/openapi.json` on your running API server for exact request and response schemas.

| Path prefix | Access | Purpose |
| --- | --- | --- |
| `/health` | Public | Server liveness check returning `{ ok: true }` |
| `/openapi.json` | Public | Compiled OpenAPI 3.1 contract for the API |
| `/api/auth/*` | Public | Better Auth sign-in, sign-out, and session endpoints |
| `/me` | Authenticated | Current user profile, role codes, and permission codes |
| `/users` | Authenticated with permission | Starter user management routes |
| `/roles` | Authenticated with permission | Starter role management routes |
| `/permissions` | Authenticated with permission | Starter permission catalog routes |
| `/files` | Authenticated | Presigned S3 upload URLs, authenticated downloads, listing, and deletion |
