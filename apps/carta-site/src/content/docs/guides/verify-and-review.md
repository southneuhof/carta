---
title: Verify and review changes
description: Run Carta's sync, module checks, and browser proof so your agent verifies real behavior instead of guessing.
---
Carta gives your coding agent deterministic commands to prove that migrations, OpenAPI types, API rules, and rendered pages work together. When you ask your agent to add tests, verify a module, or audit coverage, `AGENTS.md` routes the work to `carta-verify` automatically.

## Sync database and contracts

After changing Drizzle schemas, seeds, or API routes, run `pnpm module:sync` to keep databases, OpenAPI output, and web types aligned.

| Change | Command | What it runs |
| --- | --- | --- |
| New or altered Drizzle schema | `pnpm module:sync --generate <name>` | Generates SQL migration, migrates and seeds dev and test databases, rebuilds OpenAPI, and regenerates web route types |
| Edited migration or seed script | `pnpm module:sync --db` | Migrates and seeds dev and test databases, rebuilds OpenAPI, and regenerates web route types |
| Route, permission, or response schema edit only | `pnpm module:sync` | Rebuilds `apps/api/.carta/openapi.json` and regenerates web API and route types |

If the isolated test database falls out of sync after repeated schema experiments, reset and reseed it without touching your development database:

```sh
pnpm --filter @southneuhof/api db:refresh:test
```

## Run code and contract gates

During active edits, your agent stays on the fast scoped loop to catch lint and type issues quickly:

```sh
pnpm verify:module --scope api --fast
pnpm verify:module --scope web --fast
```

Run `pnpm format` if web formatting fails. Once all edits are complete, run the full module gate from the workspace root:

```sh
pnpm verify:module
```

Failure logs are saved under `.local/verification/verify-module/` so you or your agent can inspect the exact error without rerunning unrelated checks.

## Prove pages in a real browser

Type checks and API tests cannot catch broken layouts, console errors, failed network calls, or missing client interactions. Carta ships `pnpm verify:ui` to capture real browser proof on desktop and mobile viewports.

Run `verify:ui` with a local JSON configuration file:

```sh
pnpm verify:ui --config .local/verify-suppliers.json
```

Create a configuration file like this example:

```json
{
	"startServers": true,
	"login": {
		"email": "admin@example.com",
		"password": "demo-password"
	},
	"routes": [
		{ "name": "suppliers-list", "path": "/suppliers", "auth": true },
		{ "name": "suppliers-new", "path": "/suppliers/new", "auth": true }
	]
}
```

Use the administrator credentials from `apps/api/.env` (`CARTA_ADMIN_EMAIL` and `CARTA_ADMIN_PASSWORD`). Because `startServers: true` launches the API against `apps/api/.env`, use an isolated target before running scripts that mutate records.

For multi-step client interactions that simple route visits cannot cover, pass `--script <path.mjs>` to `pnpm verify:ui`. After each run, inspect `report.json` and `contact-sheet.png` in the output directory.

Run database-sharing tests and browser commands one at a time, never in parallel.

## What Carta tests and what it skips

Carta's `carta-verify` skill bans tautological tests that mirror framework internals or assert things TypeScript already checks.

Ask your agent to focus test coverage on observable application behavior:

- **Permissions and ownership.** Verify unauthorized users receive HTTP 403 and state stays unchanged.
- **Business writes and conflicts.** Verify uniqueness rules, state transitions, and persisted writes with a fresh read against the real test database.
- **Business calculations.** Test formulas and decision rules at the cheapest reliable unit boundary.
- **Custom client journeys.** Use browser proof when lower layers cannot observe the interaction.

Skip tests that only restate standard CRUD wiring, required field checks, static labels, or request pass-throughs.

## Review your agent's handoff

Before you accept a completed module, check five items:

1. **Migration SQL.** Read the generated `.sql` file under `apps/api/drizzle/` to confirm indexes, constraints, and nullability match existing data.
2. **Design status.** Confirm `plans/<module>/design.md` shows `Implementation: Current` only after both `pnpm verify:module` and `pnpm verify:ui` pass.
3. **Browser evidence.** Open `contact-sheet.png` and `report.json` from `verify:ui` to confirm desktop and mobile layouts look right with zero runtime errors.
4. **Framework boundaries.** Confirm `git status` shows no unintended edits under `packages/`.
5. **Reported gaps.** Read the agent's summary for any skipped checks or follow-up setup steps.

Next, learn how to configure storage, connect other backends, deploy, and update Carta in [Configure, update, and operate](/docs/guides/configure-and-deploy/).
