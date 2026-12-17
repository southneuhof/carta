---
title: Build your first module
description: Add a Suppliers module by writing rules, approving a plan, and testing the result.
---
Follow this walkthrough to add a Suppliers module to your starter app. Complete [Get started](/docs/) first and open `my-app` directly in your agent.

## How features get built

Every feature follows four steps:

1. Describe your rules and ask for a plan.
2. Review `plans/<module>/design.md` and approve it.
3. Ask your agent to build the approved plan.
4. Check the automated results and test the screens in your browser.

Planning first stops your agent from guessing permissions, duplicate checks, or status rules.

## Step 1. Describe your rules

Paste this prompt into your agent:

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

Your agent writes a draft in `plans/suppliers/design.md`. Read it and answer any open questions.

## Step 2. Approve the plan

Wait until the plan matches what you want, then approve it:

```text
The Suppliers plan in plans/suppliers/design.md looks right.
Approve the plan and mark it Design: Approved. Do not start building yet.
```

## Step 3. Build the module

Stop `pnpm dev` before migrations run if you use the default local file database. Then send this prompt:

```text
Implement plans/suppliers/design.md.
Follow our project rules for database changes, permissions, web screens, and tests.
Run the module checks and browser proof on desktop and mobile viewports, and report every check and any open gaps.
```

Your agent creates the database table, API routes, permissions, web screens, and tests, then runs `pnpm verify:module` and `pnpm verify:ui`. When checks pass, it marks the plan `Implementation: Current`.

## Step 4. Test in the browser

Start the app again with `pnpm dev` if you stopped it, then open the local web URL:

1. Open Suppliers in the sidebar.
2. Create a supplier with code `SUP-01`.
3. Try creating `sup-01` and confirm it rejects the duplicate code.
4. Deactivate `SUP-01` and confirm it stays in the list.
5. Open `contact-sheet.png` from the verification output to check desktop and mobile layouts.

Next, read [Plan features](/docs/guides/design-and-plan/).
