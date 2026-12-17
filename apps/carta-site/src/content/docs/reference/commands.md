---
title: Commands and workspace
description: Lookup reference for Carta workspace commands, directory ownership, environment files, and starter routes.
---
Use this page as a lookup table for root scripts, workspace directories, environment files, and starter API routes.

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
| `.agents/skills/` | Skills | Agent playbooks (`carta-design`, `carta-build-module`, `carta-api`, `carta-web`, `carta-forms`, `carta-verify`, `carta-framework-audit`, `writing-for-agents`) |
| `apps/api` | Your project | Hono, Sprindle, Drizzle, and Better Auth backend |
| `apps/web` | Your project | Vue 3, Vite, Pinia, Vue Router, and Loom frontend |
| `packages/sprindle` | Carta subtree | Backend file routing, scopes, entities, and OpenAPI compiler |
| `packages/loom` | Carta subtree | Vue resources, views, forms, tables, filters, and inputs |
| `packages/spool` | Carta subtree | Browser print (PDF) and Excel (XLSX) exports |
| `docs/` | Project and Carta | Wire protocol, routing, web architecture, framework sync, and ADRs |

## Environment files

| File | Required settings |
| --- | --- |
| `apps/api/.env` | `API_PORT`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APP_ORIGIN`, `CARTA_ADMIN_EMAIL`, `CARTA_ADMIN_PASSWORD`, plus `S3_*` variables for file uploads |
| `apps/web/.env` | `WEB_PORT`, `VITE_API_URL` |
| `apps/api/.env.test` | Isolated `DATABASE_URL` for Vitest API tests |
| `apps/api/.env.e2e` | Isolated `DATABASE_URL` and optional S3 overrides for E2E runs |

## Starter API routes

All routes under `apps/api/src/routes/(authenticated)/` require a valid Better Auth session cookie. Open `/openapi.json` on your running API server for exact request and response schemas.

| Path prefix | Access | Purpose |
| --- | --- | --- |
| `/health` | Public | Server liveness check returning `{ ok: true }` |
| `/openapi.json` | Public | Compiled OpenAPI 3.1 contract for the API |
| `/api/auth/*` | Public | Better Auth sign-in, sign-out, and session endpoints |
| `/me` | Authenticated | Current user profile, role codes, and permission codes |
| `/users` | Authenticated + permission | Starter user management routes |
| `/roles` | Authenticated + permission | Starter role management routes |
| `/permissions` | Authenticated + permission | Starter permission catalog routes |
| `/files` | Authenticated | Presigned S3 upload URLs, authenticated downloads, listing, and deletion |
