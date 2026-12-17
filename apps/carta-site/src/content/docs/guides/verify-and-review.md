---
title: Check the result
description: Verify what your AI agent built using automated checks, browser screenshots, hands-on testing, and the handoff summary.
---
You do not need to read TypeScript or SQL to check whether a new feature works. Carta gives your agent built-in checks and browser screenshot tools so you can review real proof before accepting a change.

## Ask for full checks and browser proof

If you use the default embedded local database, stop `pnpm dev` before running verification commands that touch the database.

Ask your agent to verify a feature end to end:

```text
Run pnpm verify:module and run browser proof with pnpm verify:ui on the Suppliers list, create, and edit screens.
Capture desktop and mobile screenshots, check for browser console or network errors, and report every result and any skipped checks.
```

`pnpm verify:module` checks that the app builds cleanly, the web screens match the server rules, and automated tests pass for permissions, validation, and saved data. `pnpm verify:ui` opens the running app in a real browser, walks the screens on desktop and mobile sizes, and records every error.

## Inspect desktop and mobile screenshots

After `pnpm verify:ui` finishes, ask your agent for the output folder path and open two files:

- `contact-sheet.png` shows desktop and mobile screenshots side by side so you can spot clipped labels, overlapping controls, or empty screens right away.
- `report.json` confirms that every screen loaded with zero browser console errors and zero failed network requests.

## Test the real scenarios yourself

Start `pnpm dev` and test the feature in your browser as a real user would:

1. Check happy paths by creating, editing, searching, and filtering records.
2. Check rejection rules by submitting missing fields, duplicate codes, or invalid status changes.
3. Check access rules by signing in with a restricted role and confirming protected actions stay blocked.
4. Reload the page after saving to confirm changes persist in the database.

## Review the agent's handoff summary

Before you finish a task, check four items in the agent's report:

1. `plans/<module>/design.md` shows `Implementation: Current`, which means both automated checks and browser proof passed.
2. Every requested check ran and passed, with no unexplained skips.
3. No framework files under `packages/` changed unless you asked for a framework change.
4. Any follow-up steps, such as adding storage keys or restarting the dev server, are listed clearly.

For `verify:ui` JSON configuration, Vitest test guidelines, and SQL migration checks, read [Configure, deploy, and update](/docs/guides/configure-and-deploy/). For individual verification and database commands, see [Commands and workspace](/docs/reference/commands/).

Next, read the technical overview in [Architecture](/docs/how-carta-works/).
