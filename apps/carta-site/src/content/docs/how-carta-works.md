---
title: How Carta works
description: Understand the agent-first workspace layout, ownership boundaries, and OpenAPI contract that keep your app consistent.
---
Carta is structured so a coding agent can build new application modules reliably without drifting from your architecture. Understanding three boundaries lets you steer your agent effectively and keep your codebase maintainable over time.

## Why Carta is agent-first

Most application templates rely on developers remembering conventions across dozens of files. Coding agents fail in those repositories because each session invents slightly different routes, schemas, and UI patterns.

Carta puts every convention directly inside your checkout as structured files that agents read before writing code:

- `AGENTS.md` sets repository-wide rules, verification requirements, and skill triggers.
- `CONTEXT.md` defines shared domain terms so the agent uses one consistent name per concept.
- `DESIGN.md` defines layout, spacing, copy, and UI component rules for web pages.
- `plans/<module>/design.md` stores approved module behavior, permissions, and workflow branches.
- `.agents/skills/` holds auto-invoked playbooks for design, API routes, Vue pages, forms, and verification, coordinated by `carta-build-module`.

When you open the project root in your coding agent, the agent reads `AGENTS.md` and loads the right skill automatically from your plain-language request. You do not have to pick or invoke skills by hand.

## What you own versus what Carta provides

A Carta workspace separates your application from reusable framework packages.

| Path | Owner | What lives here |
| --- | --- | --- |
| `apps/api` | Your project | Drizzle tables, Zod schemas, Sprindle routes, Better Auth setup, permissions, migrations, and seeds |
| `apps/web` | Your project | Vue file routes, Loom resources, page views, route access, navigation, and generated API client |
| `plans/` | Your project | Active module designs (`plans/<module>/design.md`) |
| `CONTEXT.md` | Your project | Domain vocabulary for your business |
| `packages/sprindle` | Carta subtree | File-based Hono routing, scopes, entities, access guards, and OpenAPI 3.1 compiler |
| `packages/loom` | Carta subtree | Vue resources, list, detail, and form views, filters, dialogs, and inputs |
| `packages/spool` | Carta subtree | Browser print (PDF) and Excel (XLSX) report exports |

By default, `AGENTS.md` instructs your agent not to modify `packages/` unless you explicitly ask. Keeping business logic in `apps/` lets you pull upstream framework improvements with `pnpm carta:update` without merge conflicts in your product code.

## One contract from database to browser

Carta connects `apps/api` and `apps/web` through an OpenAPI 3.1 contract rather than shared database imports.

1. Your API module defines its Drizzle table, Zod schemas, Sprindle entity, and routes with explicit permission codes.
2. `pnpm module:sync` compiles those routes into `apps/api/.carta/openapi.json`.
3. `apps/web` reads that OpenAPI document and generates typed request helpers, runtime Zod schemas, and permission constants in `apps/web/src/api/`.
4. Vue pages bind Loom resources to those generated helpers and check permissions returned by `GET /me`.

This boundary gives your coding agent immediate compiler feedback. If the agent changes a field name, response shape, or permission code in `apps/api`, `pnpm verify:module` flags every mismatched caller in `apps/web` before the code ever reaches a browser.

Because the web app only speaks the Carta HTTP wire protocol and OpenAPI 3.1, you can also point `apps/web` at a different backend if your project outgrows or replaces the Node API.

## The starter app is a template

A fresh Carta project ships with working authentication via Better Auth, a dashboard, and a **Settings** section for **Users**, **Roles**, and **Permissions**.

This starter code lives inside `apps/api` and `apps/web` as ordinary project code. Use it as a working reference for how Carta wires scopes, permissions, and Loom resources, or ask your agent to adapt or replace the access model to fit your organization.

Next, learn how to steer module specifications in [Design and plan modules](/docs/guides/design-and-plan/).
