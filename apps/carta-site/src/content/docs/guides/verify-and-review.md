---
title: Check the result
description: Verify changes with automated checks, browser screenshots, and manual testing.
---
Verify new features with automated checks, browser screenshots, and a quick manual pass before accepting them.

## Run automated checks and browser proof

Stop `pnpm dev` first if you use the local file database. Ask your agent to run both checks:

```text
Run pnpm verify:module and run browser proof with pnpm verify:ui on the Suppliers list, create, and edit screens.
Capture desktop and mobile screenshots, check for browser console or network errors, and report every result and any skipped checks.
```

- `pnpm verify:module` checks builds, TypeScript types, API contracts, and automated tests.
- `pnpm verify:ui` opens the running app in a browser on desktop and mobile viewports and logs any console or network errors.

## Inspect screenshots

Ask your agent for the `verify:ui` output directory and inspect two files:

- `contact-sheet.png` puts desktop and mobile screenshots side by side so you can catch clipped labels, overlap, or blank states.
- `report.json` lists every route tested along with console and network error counts.

## Test the app yourself

Start `pnpm dev` and test four cases in your browser:

1. Create, edit, search, and filter records.
2. Submit invalid input, duplicate codes, or blocked status changes.
3. Sign in with a restricted role and confirm protected actions stay blocked.
4. Reload after saving to confirm changes persist.

## Check the summary

Before wrapping up a task, confirm that:

1. `plans/<module>/design.md` shows `Implementation: Current`.
2. Every requested check ran and passed with no unexplained skips.
3. No files under `packages/` changed unless you asked for a framework edit.
4. Any follow-up steps, such as setting storage keys, are listed clearly.

Next, read [Architecture](/docs/how-carta-works/).
