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

Select representative changed routes with `name` and `path`. Use `selector`
or `waitFor` to wait for visible content. Add `click` with one Playwright
selector or an array of selectors in click order. The verifier waits for local
requests to settle before it captures the new state. Set `auth: false` for
anonymous access or use `{ email, password }` to override `login`. Keep login
configs in `.local/`. The default captures desktop light at 1440 px. Set
`themes` to `"dark"` or `["light", "dark"]` when you edit theme CSS, Chart.js or
canvas colors, or explicit `dark:` overrides. Keep `--timeout` at 30000 ms or
more for the first load of a new Vite server. Use `--concurrency <n>`
(default `4`) to set the number of capture workers.

API tests own all database state transitions and business rules. Use
`--script <path.mjs>` (or `script` in config) in the same `verify:ui` run only
for custom client state that `vue-tsc`, API tests, and `click` cannot prove.
Keep the script to 20 to 30 lines. Examples include live client calculations
and manual multi-pane mutation and refresh. Export an async default function that
receives `{ browser, newContext, loginContext, webUrl, apiUrl, outDir,
assertPageClean }`. Navigate to the web origin before reading local storage.
Call `await assertPageClean(page)`.

When at least two captures pass, the verifier writes one labeled
`contact-sheet.png` to the output directory. The `contactSheet` field in
`report.json` and the JSON summary gives its path. Inspect the sheet and use
`--routes` to capture only the routes that changed after a visual fix.

For a maintained Playwright spec, use its package script against the authorized
isolated E2E target (the default E2E fixture resets its database and clears its
storage bucket). For the standalone `control.mjs` Users HTTP harness, see
[Users recipe](../features/users.md).
