---
title: Build your first module
description: Build and test a Suppliers feature with your AI coding agent using the four-step Carta loop.
---
In this tutorial, you build a **Suppliers** feature with your AI coding agent. You describe the business rules, approve a short written plan, let the agent build the feature, and test the running screens in your browser.

Complete [Get started](/docs/) first and open your `my-app` folder directly in your AI coding agent.

## The four-step loop

Every new feature in Carta follows four steps:

1. Describe your rules and ask your agent to draft a plan.
2. Review `plans/<module>/design.md` and approve the plan.
3. Ask your agent to build the approved plan.
4. Check the automated proof and test the screens in your browser.

You do not need to name internal skills or frameworks in your prompts. Because you opened the project root, `AGENTS.md` routes planning and build requests automatically.

Separating planning from building stops your agent from guessing permissions, duplicate checks, or status rules.

## Step 1. Describe your rules

State what users need to do, who has access, and what must be blocked. Paste this prompt into your agent:

```text
Draft an initial plan for a Suppliers module in plans/suppliers/design.md.

Requirements:
- Each supplier has a code, name, contact email, and status (active or inactive).
- Supplier codes must be unique regardless of letter case (SUP-01 and sup-01 conflict).
- Users with manage-suppliers permission can create, edit, and deactivate suppliers.
- Users with view-suppliers permission can search and view suppliers, but cannot change them.
- Deactivated suppliers stay in the list for history and cannot be deleted.

Ask me only about unresolved behavior, access, or data choices. Do not write application code yet.
```

Your agent reads `AGENTS.md`, `CONTEXT.md`, `DESIGN.md`, and the starter app, then writes `plans/suppliers/design.md` with `Design: Draft` and `Implementation: Not started` at the top.

Read `plans/suppliers/design.md` and answer any questions the agent raises about access, validation, or status changes.

## Step 2. Approve the plan

Wait to request code until the rules in `plans/suppliers/design.md` match what you want. When the plan looks right, send explicit approval:

```text
The Suppliers plan in plans/suppliers/design.md looks right.
Approve the plan and mark it Design: Approved. Do not start building yet.
```

Your agent updates the top of the file to `Design: Approved`. The approved plan stays in your repository beside your app.

## Step 3. Build the feature

If you use the default embedded local database, stop the running `pnpm dev` server before your agent runs database migrations. You can start the app again after the build finishes.

Send this prompt to build the module:

```text
Implement plans/suppliers/design.md.
Follow our project rules for database changes, permissions, web screens, and tests.
Run the module checks and browser proof on desktop and mobile viewports, and report every check and any open gaps.
```

Your agent marks `plans/suppliers/design.md` as `Implementation: In progress` and builds the full feature:

1. Adds the supplier table, validation rules, and server endpoints.
2. Wires the `view-suppliers` and `manage-suppliers` permissions.
3. Runs the database migration and regenerates typed connections so the web app matches the server.
4. Builds the **Suppliers** navigation item, list page, detail view, and create and edit forms.
5. Adds automated tests for your business rules, such as duplicate code rejection and role restrictions.
6. Runs `pnpm verify:module` and `pnpm verify:ui` to test the code and capture desktop and mobile browser screenshots.

When every check passes, the agent updates `plans/suppliers/design.md` to `Implementation: Current`.

To inspect the generated files, workspace ownership, and OpenAPI contract behind this build, read [Architecture](/docs/how-carta-works/).

## Step 4. Check in the browser

Start the app again with `pnpm dev` if you stopped it for migrations, then open the local web URL in your browser.

1. Select **Suppliers** in the navigation menu.
2. Create a supplier with code `SUP-01`.
3. Try to create another supplier with code `sup-01`. You see a validation error on the code field, and no duplicate record is saved.
4. Deactivate `SUP-01` and confirm it stays visible in the list instead of being deleted.
5. Open the desktop and mobile screenshot sheet (`contact-sheet.png`) from the agent's verification report to confirm the layout looks clean.

Next, learn how to write clear plans as your app grows in [Plan features](/docs/guides/design-and-plan/).
