---
title: Build your first module
description: Walk through the four-step Carta agent loop to design, build, and verify a Suppliers module.
---
In this tutorial, you build a **Suppliers** module with your coding agent. You will define business rules in a design file, approve the design, let the agent generate the database, API, and Vue pages, and verify the running module in a browser.

Make sure Carta already runs locally from [Get started](/docs/).

## The four-step loop

Every new feature in Carta follows four steps:

1. Ask your agent to draft a module design.
2. Review the business rules in `plans/<module>/design.md` and approve the design.
3. Ask your agent to implement the approved design.
4. Check the verification report and test the running pages.

You do not need to name skills in your prompts. `AGENTS.md` automatically routes design requests to `carta-design` and implementation requests to `carta-build-module`, the main module router skill.

Separating design from implementation stops the agent from guessing your permissions, uniqueness rules, or workflow states.

## Step 1. Draft the module design

Open your project root in your coding agent and describe what users need to do. Mention roles, unique fields, and edge cases up front.

```text
Draft an initial design for a Suppliers module in plans/suppliers/design.md.

Requirements:
- Each supplier has a code, name, contact email, and status (active or inactive).
- Supplier codes must be unique regardless of letter case (SUP-01 and sup-01 conflict).
- Users with manage-suppliers permission can create, edit, and deactivate suppliers.
- Users with view-suppliers permission can search and view suppliers, but cannot change them.
- Deactivated suppliers stay in the list for audit history and cannot be deleted.

Ask me only about unresolved behavior, access, or data choices. Do not write application code yet.
```

The agent reads `AGENTS.md`, `CONTEXT.md`, `DESIGN.md`, and the starter modules. It creates `plans/suppliers/design.md` marked `Design: Draft` and `Implementation: Not started`.

Open `plans/suppliers/design.md` and check that the file records your rules clearly. Answer any product questions the agent raises about access, validation, or state transitions.

## Step 2. Approve the design

Do not ask for code until the rules in `plans/suppliers/design.md` match what you want. When the design is right, give explicit approval.

```text
The Suppliers design in plans/suppliers/design.md looks right.
Approve the design and mark it Design: Approved. Do not start implementation yet.
```

The agent updates the status header to `Design: Approved`. You now have a reviewed specification stored in Git beside your code.

## Step 3. Implement across API and web

Ask your agent to build the module from the approved design.

```text
Implement plans/suppliers/design.md.
Follow our project conventions for database migrations, permissions, OpenAPI sync, and Loom views.
Report every check you run and any open gaps.
```

`AGENTS.md` routes this request into `carta-build-module`, which automatically loads `carta-api`, `carta-web`, `carta-forms`, and `carta-verify` in dependency order:

1. Marks `plans/suppliers/design.md` as `Implementation: In progress`.
2. Creates the Drizzle table, Zod schemas, and Sprindle entity under `apps/api/src/routes/(authenticated)/suppliers/schema.ts`.
3. Adds `view-suppliers` and `manage-suppliers` permissions in `apps/api/src/identity.ts` and wires Sprindle `+scope.ts` and `+server.ts` routes.
4. Runs `pnpm module:sync --generate add_suppliers` to generate the SQL migration, migrate and seed the development and test databases, rebuild `apps/api/.carta/openapi.json`, and regenerate typed web API and route files.
5. Creates the Loom resource, Vue views, and file routes under `apps/web/src/routes/(authenticated)/suppliers/`, registers route access in `apps/web/src/framework/routeAccess.ts`, and adds navigation in `apps/web/src/manifest/index.ts`.
6. Adds focused API tests for real business rules such as case-insensitive duplicate codes and role enforcement.

## Step 4. Verify in code and browser

Before finishing, the agent runs the module gate and browser proof.

```sh
pnpm verify:module
```

`pnpm verify:module` checks linting, type checking, architecture checks, and unit and API tests across the workspace.

To verify the rendered UI, the agent runs `pnpm verify:ui` against the local app, captures desktop and mobile screenshots, and checks the page for console errors or failed requests. When both code and browser checks pass, the agent updates `plans/suppliers/design.md` to `Implementation: Current`.

## Check the result yourself

Start `pnpm dev` if it is not running and open the app in your browser.

1. Select **Suppliers** in the navigation menu.
2. Create a supplier with code `SUP-01`.
3. Try to create another supplier with code `sup-01`. You see a validation error on the code field and no duplicate record in the database.
4. Inspect the generated migration SQL under `apps/api/drizzle/` and the agent's verification report.

To understand why Carta separates `apps/`, `packages/`, and `.agents/skills/`, read [How Carta works](/docs/how-carta-works/).
