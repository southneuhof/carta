---
name: verify-carta-module
description: Exclude low-value application tests and verify selected business outcomes and critical failures.
---

# Module verification

## Exclude module tests

| Excluded purpose | Examples |
|---|---|
| Basic schemas and inventories | Required text, bounds, nulls, enum acceptance, dates, field or export lists |
| Pass-through transport and payloads | URL, method, copied values, display-field omission, request counts |
| Standard assets and forms | Metadata, retained IDs, required state, draft retention, duplicate clicks |
| Standard request lifecycle | Retry, cancellation, stale responses, refresh, navigation, invalidation |
| Standard presentation and aliases | Labels, DOM order, colors, ordinary mobile states, constants |

Classify by purpose even when code is custom. Preserve business security,
ownership, calculations, workflow rules, and explicit acceptance cases.

## Select proof

| Changed behavior | Proof |
|---|---|
| Standard CRUD and declarations | Lint, types, configuration review |
| HTTP contract and operation permission | Build OpenAPI, sync web, check changed route or access |
| Business write, query, scope, or side effect | API test with real database and distinguishing records |
| Business calculation or decision | Focused unit test when cheapest |
| Custom visual state or user journey | Render or interact when lower boundaries cannot establish it |
| External integration | Current provider evidence or authorized bounded live proof |

Reuse existing owner tests and shared policy proof. Add cases only for distinct
risks. Record the selected outcomes and failures in existing delivery notes.
Apply [$test-audit](../test-audit/SKILL.md) to test changes. Use production entry
points, mock only external systems at existing boundaries, and check persistence
with a fresh read. Keep selected assertions when a prerequisite is missing.

## Execute

- Run `pnpm module:preflight -- --needs api,web,test`. Add `,storage` only for S3 storage checks.
- Inner loop: `pnpm verify:module --scope api --fast` or `pnpm verify:module --scope web --fast`. Select tests with `--api-test <path>` and `--web-test <path>`. Use `--skip-api-test` or `--skip-web-unit` when a suite is outside the proof.
- Format web files with `pnpm format`.
- Refresh an out-of-sync disposable test database with `pnpm --filter @southneuhof/api db:refresh:test`. The command guards the target, drops its tables, migrates, and seeds.
- Final gate: run `pnpm verify:module` once after edits. Inspect summaries and failed step logs under `.local/verification/verify-module/`.
- Run module and browser commands serially. Keep proof that shares a database or manifest serial. After corrections, repeat affected checks.

## Browser proof

Run `pnpm verify:ui --config <path.json>`. Use `startServers: true` to start
and stop owned servers, or supply `webUrl` and `apiUrl`. The owned API uses
`apps/api/.env`. Use an isolated target for writes, including with `--preview`.
Keep credential configs under `.local/`. Set `login: { email, password }`
and `routes: [{ name, path, auth?, waitFor?, selector?, click? }]`. Use
`auth: false` for anonymous routes or credentials to override login. `click`
accepts one selector or an array in order. Default capture is desktop light at
1440px. Use `themes` for dark proof and at least 30000 ms for cold Vite loads.

Use a 20–30 line `--script <path.mjs>` only for custom client effects that
types, API tests, and route clicks cannot prove. Export a default async
function receiving `{ browser, newContext, loginContext, webUrl, apiUrl, outDir, assertPageClean }`.
Navigate to the web origin before reading storage and call `await assertPageClean(page)`.
During debugging, use `--skip-captures` to rerun only the `--script` workflow in
`verify:ui`, which sets `reducedMotion: 'reduce'` by default.

Read `report.json` and inspect `contact-sheet.png` when two or more captures
pass, or inspect the single image. Re-capture changed routes with `--routes`.
Use maintained E2E specs only against an authorized isolated target, because
their fixture resets the database and clears its bucket. Report checks,
evidence, and gaps. Keep evidence under `.local/verification/` without secrets
and clean up owned processes and fixtures.
