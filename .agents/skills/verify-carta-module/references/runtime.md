# Runtime proof

## Verification commands

Run these commands from the repository root:

- Inner-loop edits: `pnpm verify:module --fast --api-test <spec>`
- Final gate: `pnpm verify:module`
- Stale test database schema: `pnpm --filter @southneuhof/api db:refresh:test`
- Prerequisites: `pnpm module:preflight -- --needs api,web,test,storage`

Run `pnpm verify:module` and `pnpm verify:ui` serially and wait for each command
to finish. Concurrent Vitest, Vite, and Chromium runs compete for CPU and can
time out. Keep live proof and API tests serial when they share a test database
or compiled manifest.

## Browser proof, only when selected

Run `pnpm verify:ui` from the repository root. Pass `--routes list=/settings/users`
or `--config <path.json>` with `webUrl`/`apiUrl` (or `startServers: true` to
boot and tear down owned local servers). The owned API uses `apps/api/.env`;
pass an isolated API URL for workflows that write test data. For `--preview`,
use a web build targeting that API.

Select representative changed routes. Configure each route with `name`,
`path`, and optional `selector`, `waitFor`, and `auth` (`false` for anonymous
or `{ email, password }` to override `login`). Keep login configs in `.local/`.
The default captures desktop light and dark at 1440 px. Keep `--timeout` at
30000 ms or more for the first load of a new Vite server. Use
`--concurrency <n>` (default `4`) to set the number of capture workers.

Capture routes and run the interactive workflow in one invocation. Pass
`--script <path.mjs>` (or `script` in config). Export an async default function
that receives `{ browser, newContext, loginContext, webUrl, apiUrl, outDir,
assertPageClean }`. Navigate to the web origin before reading local storage.
Call `await assertPageClean(page)` and verify saved data with a fresh read.
After a visual change, use `--routes` to capture only the routes that changed.
Inspect `report.json` and the PNGs under `.local/verification/` before reporting.

For a maintained Playwright spec, use its package script against the authorized
isolated E2E target (the default E2E fixture resets its database and clears its
storage bucket). For the standalone `control.mjs` Users HTTP harness, see
[Users recipe](../features/users.md).
