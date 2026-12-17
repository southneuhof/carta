---
title: Architecture
description: Workspace layout, package ownership, OpenAPI 3.1 contract, and database runtime in Carta.
---
A Carta repository separates your application code from framework packages and connects the API and web app through OpenAPI 3.1.

## Workspace ownership

| Path | Owner | Contents |
| --- | --- | --- |
| `apps/api` | Your project | Drizzle tables, Zod schemas, Sprindle routes, Better Auth setup, permissions, migrations, and seeds |
| `apps/web` | Your project | Vue file routes, Loom resources, page views, route access, navigation, and generated API client |
| `plans/` | Your project | Module plans at `plans/<module>/design.md` |
| `CONTEXT.md` | Your project | Shared domain vocabulary |
| `packages/sprindle` | Carta subtree | File-based Hono routing, scopes, entities, access guards, and OpenAPI 3.1 compiler |
| `packages/loom` | Carta subtree | Vue resources, list, detail, and form views, filters, dialogs, and inputs |
| `packages/spool` | Carta subtree | Browser print PDF and Excel XLSX exports |

Keeping product logic inside `apps/` lets you pull upstream framework updates with `pnpm carta:update` without conflicts in your application code.

## Repository conventions

Conventions live in the repository as plain files so people and agents follow the same rules:

- `AGENTS.md` defines project rules, verification gates, and workflow triggers.
- `CONTEXT.md` defines domain terms so names stay consistent across screens and schemas.
- `DESIGN.md` defines layout, spacing, copy, and component rules for `apps/web`.
- `plans/<module>/design.md` records approved module behavior, permissions, and workflows.
- `.agents/skills/` holds task playbooks for planning, API routes, Vue pages, forms, and verification.

## OpenAPI 3.1 boundary

`apps/api` and `apps/web` share an OpenAPI 3.1 contract rather than importing each other's code.

1. Each API module defines its Drizzle table, Zod schemas, Sprindle entity, and routes with explicit permission codes.
2. `pnpm module:sync` compiles routes into `apps/api/.carta/openapi.json`.
3. `apps/web` generates typed request helpers, runtime Zod schemas, and permission constants in `apps/web/src/api/`.
4. Vue pages bind Loom resources to those helpers and check permissions returned by `GET /me`.

If a field name, response shape, or permission changes in `apps/api`, `pnpm verify:module` flags every mismatched caller in `apps/web`. Because the web app depends only on the OpenAPI contract and HTTP wire protocol, you can point `apps/web` at a different backend if needed.

## Database runtime

`apps/api/src/db.ts` selects the database driver from `DATABASE_URL`:

- `pglite://` opens a local PGlite folder under `.local/db/` for development and tests without installing PostgreSQL.
- `postgresql://` connects to a PostgreSQL server.
- Production builds and `NODE_ENV=production` refuse `pglite://` URLs.

Switching between local PGlite and a PostgreSQL server changes only `DATABASE_URL`. Drizzle tables, SQL migrations, queries, and tests stay the same.

## Starter code

A new project includes Better Auth sign-in, a dashboard, and Settings for Users, Roles, and Permissions inside `apps/api` and `apps/web`. Treat it as ordinary project code that you can edit or replace.

Next, read [Configure, deploy, and update](/docs/guides/configure-and-deploy/).
