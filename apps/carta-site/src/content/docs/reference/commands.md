---
title: Commands and workspace
description: Root commands, package scripts, directory layout, skills, environment files, and starter API routes.
---
## Root workspace commands

| Command | Purpose |
| --- | --- |
| `pnpm setup:local` | Create missing `.env` files from templates without overwriting existing files |
| `pnpm module:preflight -- --needs api,web,test,browser,storage` | Check local config files, ports, databases, browser binary, and S3 bucket |
| `pnpm dev` | Start the API and web servers together |
| `pnpm dev:api` | Start only the API server |
| `pnpm dev:web` | Start only the web server |
| `pnpm module:sync` | Rebuild `apps/api/.carta/openapi.json` and regenerate web API and route types |
| `pnpm module:sync --db` | Migrate and seed dev and test databases, then sync OpenAPI and web types |
| `pnpm module:sync --generate <name>` | Generate a Drizzle migration, migrate and seed dev and test databases, and sync contracts |
| `pnpm verify:module` | Run lint, type checks, architecture checks, and tests |
| `pnpm verify:module --scope api --fast` | Run fast lint and type checks for `apps/api` |
| `pnpm verify:module --scope web --fast` | Run fast lint and type checks for `apps/web` |
| `pnpm verify:ui --config <path.json>` | Run Playwright browser proof and write `report.json` and `contact-sheet.png` |
| `pnpm test` | Run architecture, unit, and API tests |
| `pnpm type-check` | Run TypeScript checks across workspace packages and apps |
| `pnpm lint` | Run workspace linters |
| `pnpm format` | Format `apps/web` with Oxfmt |
| `pnpm packages:status` | Show subtree sources and branches for `packages/*` |
| `pnpm carta:update` | Pull upstream `packages/*` subtrees, install dependencies, and run type checks and tests |
| `pnpm skills:add <name>` | Install one skill from `southneuhof/skills` into `.agents/skills/` |
| `pnpm skills:update` | Update tracked skills |

To scaffold and boot a project manually in a terminal:

```sh
npx --yes create-carta-app@latest my-app
cd my-app
pnpm dev
```

`create-carta-app` installs dependencies, runs `pnpm setup:local`, migrates the local PGlite database, and seeds the starter administrator account. Pass `--remote <private-repo-url>` to `create-carta-app` to point `origin` at your repository.

## Package commands

| Command | Purpose |
| --- | --- |
| `pnpm --filter @southneuhof/api db:migrate` | Apply migrations to the development database |
| `pnpm --filter @southneuhof/api db:seed` | Seed the development database and administrator user |
| `pnpm --filter @southneuhof/api db:refresh` | Reset, migrate, and reseed the development database |
| `pnpm --filter @southneuhof/api db:refresh:test` | Reset, migrate, and reseed the test database |
| `pnpm --filter @southneuhof/api contract:build` | Compile `apps/api/.carta/openapi.json` |
| `pnpm --filter @southneuhof/api routes:build` | Generate `.sprindle/routes.ts` and `.sprindle/types/` |
| `pnpm --filter @southneuhof/framework-web api:sync` | Generate web API client types, Zod schemas, and permissions from OpenAPI |
| `pnpm --filter @southneuhof/framework-web build` | Sync the API contract, type-check, and build the web bundle |

## Workspace layout

| Path | Owner | Contents |
| --- | --- | --- |
| `AGENTS.md` | Project and Carta | Top-level project rules and workflow triggers |
| `CONTEXT.md` | Your project | Shared domain glossary |
| `DESIGN.md` | Project and Carta | Layout, spacing, and UI copy rules for `apps/web` |
| `plans/` | Your project | Module plans at `plans/<module>/design.md` |
| `.agents/skills/` | Skills | Playbooks for planning, API, web, forms, verification, and audits |
| `.local/db/` | Local machine | Default local PGlite database directories |
| `.local/storage/` | Local machine | Default local file storage directories |
| `apps/api` | Your project | Hono, Sprindle, Drizzle, and Better Auth backend |
| `apps/web` | Your project | Vue 3, Vite, Pinia, Vue Router, and Loom frontend |
| `packages/sprindle` | Carta subtree | Backend file routing, scopes, entities, and OpenAPI compiler |
| `packages/loom` | Carta subtree | Vue resources, views, forms, tables, filters, and inputs |
| `packages/spool` | Carta subtree | Browser print PDF and Excel XLSX exports |
| `docs/` | Project and Carta | Wire protocol, routing, web architecture, framework sync, and ADRs |

## Skills

Playbooks live in `.agents/skills/<name>/SKILL.md`.

| Skill | Scope |
| --- | --- |
| `carta-build-module` | Coordinates building, extending, fixing, or reviewing a module across database, API, and web |
| `carta-design` | Surveys existing code, writes `plans/<module>/design.md`, updates `CONTEXT.md`, and records ADRs |
| `carta-api` | Drizzle tables, Zod schemas, Sprindle routes, permissions, and transactions in `apps/api` |
| `carta-web` | Loom resources, list and detail views, filters, dialogs, routes, and navigation in `apps/web` |
| `carta-forms` | Form fields, validation schemas, lookup pickers, editable tables, and file uploads |
| `carta-verify` | Proof selection, test quality gates, and module and browser checks |
| `carta-framework-audit` | Audits `packages/sprindle` or `packages/loom` against the framework quality profile |
| `writing-for-agents` | Edits to `AGENTS.md` or skill files |

If your agent does not load `.agents/skills/` automatically, name the file directly:

```text
Read AGENTS.md and .agents/skills/carta-build-module/SKILL.md.
Review the Suppliers module against plans/suppliers/design.md and report any gaps with file paths.
Do not edit any files.
```

Install or update skills from `southneuhof/skills`:

```sh
pnpm skills:add carta-build-module
pnpm skills:update
```

Check `git diff` after running `pnpm skills:update` to preserve local edits.

## Environment files

| File | Settings | Default local `DATABASE_URL` |
| --- | --- | --- |
| `apps/api/.env` | `API_PORT`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APP_ORIGIN`, `CARTA_ADMIN_EMAIL`, `CARTA_ADMIN_PASSWORD`, optional `S3_*` | `pglite://.local/db/dev` |
| `apps/web/.env` | `WEB_PORT`, `VITE_API_URL` | None |
| `apps/api/.env.test` | Isolated `DATABASE_URL` for Vitest API tests | `pglite://.local/db/test` |
| `apps/api/.env.e2e` | Isolated `DATABASE_URL` and optional S3 overrides for E2E runs | `pglite://.local/db/e2e` |

To use PostgreSQL instead of local PGlite, replace `DATABASE_URL` with a `postgresql://` string in each API `.env` file. Production builds and `NODE_ENV=production` require `postgresql://`.

## Starter API routes

Routes under `apps/api/src/routes/(authenticated)/` require a Better Auth session cookie. Open `/openapi.json` on your running API server for exact schemas.

| Path prefix | Access | Purpose |
| --- | --- | --- |
| `/health` | Public | Liveness check returning `{ ok: true }` |
| `/openapi.json` | Public | Compiled OpenAPI 3.1 document |
| `/api/auth/*` | Public | Better Auth sign-in, sign-out, and session routes |
| `/me` | Authenticated | Current user profile, roles, and permissions |
| `/users` | Authenticated with permission | Starter user management |
| `/roles` | Authenticated with permission | Starter role management |
| `/permissions` | Authenticated with permission | Starter permission catalog |
| `/files` | Authenticated | Presigned S3 upload URLs, downloads, listing, and deletion |
