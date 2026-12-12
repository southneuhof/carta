---
title: "Review an agent’s work"
description: "Check a module against its approved rules, read the verification reports, and identify work the agent could not verify."
---

Start with the rule most likely to cost someone time or data if it breaks. In the [Products tutorial](/docs/products/), a duplicate SKU must never replace an existing product. A screenshot of an error tells you what the editor saw. A fresh read tells you what the application saved.

## Request evidence for each rule

```text
Use $verify-carta-module to review the Products changes against
plans/products/design.md. For each rule, give the observed result
and point to the check or capture that supports it.
Identify any migration, seed, or environment changes.
List failed, skipped, and unverified cases separately.
Use isolated local data. Keep credentials out of the report.
```

Match the evidence to the question.

| Question | Evidence to inspect |
| --- | --- |
| Does the editor see which field needs attention? | A browser capture after the failed submission. |
| Does `a-100` conflict with `A-100`? | An API test against PostgreSQL. Check that a different SKU succeeds and the original record stays unchanged. |
| Can a viewer change a product through the API? | A rejected write with otherwise valid data. A fresh read must show no change. |
| Can the client read the new field? | The generated OpenAPI contract, synchronized web types, and the affected page. |

Ask the agent to reuse existing checks when they cover the risk. Apply `$test-audit` before changing tests. For a regression, ask which failure the agent reproduced before the fix.

## Read the module report

The agent can use focused checks while it edits. After the last change, look for a complete run from the project root.

```sh
pnpm module:preflight -- --needs api,web,test
pnpm verify:module
```

The default run builds the API, runs API tests and lint, checks web types, runs web unit tests and lint, and checks the project architecture. Each step has a log under `.local/verification/verify-module/`. Start with the first failed step. A failed API build can prevent the API tests from running.

## Inspect the page

Ask the agent to capture the actual route and state you changed. Store the configuration under `.local/`. For example, this configuration captures the starter's public sign-in page at two widths without credentials.

```json
{
	"startServers": true,
	"viewports": ["desktop", "mobile"],
	"routes": [
		{
			"name": "login",
			"path": "/auth/login",
			"auth": false,
			"selector": "form"
		}
	]
}
```

Save the example as `.local/login.json`. Run the capture after the module checks finish.

```sh
pnpm verify:ui --config .local/login.json
```

For a protected route, use a local test account in the config's `login` object and remove `auth: false`. For a write, verify the database target first. When the command starts the API, it uses `apps/api/.env`, even in preview mode. Use an isolated target for any action that changes data.

Open `.local/verification/verify-ui/report.json`. Check the route, viewport, and result for each capture. Open the PNG files or `contact-sheet.png` for multiple successful captures. A sign-in screenshot only verifies the sign-in page. Ask for a separate interaction check if your rule depends on a sequence of edits.

## Resolve missing evidence

| Symptom | Next step |
| --- | --- |
| Preflight cannot connect to the test database. | Check the isolated database in `apps/api/.env.test` and confirm that it exists. Keep local development data intact. |
| A migration conflicts with existing tables. | Stop writes. Compare the target and migration history before deciding how to reconcile them. |
| A protected page redirects to sign-in. | Check the account, API origin, and access settings for the selected route. |
| A capture times out before the page is ready. | Check the local server logs and the selector first. Set the route's `waitTimeout` in milliseconds if the correct element needs longer. |

Rerun affected checks after a fix. Keep the implementation status open until the code and browser checks pass. See the [command reference](/docs/reference/cli/) for more options.
