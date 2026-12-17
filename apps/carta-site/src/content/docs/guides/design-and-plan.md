---
title: Plan features
description: Decide when to plan first, write clear business rules, review module plans, and keep shared terms consistent.
---
Before you add a new feature or change existing data, permissions, or workflows, describe what you want in plain language. Your agent reads `AGENTS.md` and drafts or updates a plan in `plans/<module>/design.md` before changing application code.

## Decide when to plan first

You do not need a plan file for small fixes that stay within your current rules. Carta matches each request to the right workflow:

| Request type | What your agent does |
| --- | --- |
| Question or survey | Reads the app and reports answers without writing a plan or editing code |
| New feature or module | Writes a new `plans/<module>/design.md` for your approval |
| Change to rules, data, or access | Updates the affected sections in `plans/<module>/design.md` for your approval |
| Small fix within current rules | Makes the fix directly and runs checks |
| Shared term or project-wide decision | Updates `CONTEXT.md` or writes a decision note in `docs/adr/` |

## Write clear business rules

Describe what your users need, not how to wire the code. Carta already includes the project rules for layout, server structure, and database wiring.

Focus your prompt on five areas only you can decide:

- **Users and access.** Name who can view, create, edit, approve, or delete records, and say whether users can touch only their own records.
- **Data rules.** List required fields, unique values including letter case, calculated totals, and links to other modules.
- **Statuses and workflows.** List valid statuses, who can move a record to the next status, and what happens if two people act at the same time.
- **Deletion and history.** State whether records are deactivated, locked after approval, or deleted permanently.
- **Files and exports.** State whether users attach files, print PDFs, or export Excel spreadsheets.

Here is an example prompt for a new feature:

```text
Write an initial plan in plans/purchase-orders/design.md.

Business rules:
- Buyers create draft purchase orders linked to an active supplier.
- A submitted order locks line items and requires a manager to approve or reject it.
- Approved orders can be exported as PDF and XLSX.
- Only draft orders can be deleted, and only by the creator or an admin.

Ask me only about unresolved product rules. Do not write application code yet.
```

## Review and approve `plans/<module>/design.md`

Every plan file tracks two status lines at the top:

- `Design` starts as `Draft` and becomes `Approved` only when you approve it. A change to data, access, or behavior sets `Design` back to `Draft` until you review it again.
- `Implementation` tracks `Not started`, `In progress`, `Current`, or `Needs update`. Your agent marks it `Current` only after automated checks and browser proof pass.

Check four items before you approve a plan:

1. Every role and access rule matches who should see or change data.
2. Edge cases, rejections, and conflicts state what triggers the problem, what the user sees, and what the user can do next.
3. Open questions are answered instead of left undecided.
4. Out-of-scope items list what this round will not build.

## Keep shared terms in `CONTEXT.md`

When your business uses specific names that an agent might mix up, record them in `CONTEXT.md`.

```text
Add "Work Order" and "Dispatch" to CONTEXT.md.
Note that "Job" and "Ticket" are ambiguous synonyms we should avoid.
```

Your agent reads `CONTEXT.md` on future tasks and keeps the same names across screens, forms, and reports.

## Record major project choices

When you make a project-wide decision that is hard to reverse later, ask your agent to save a short Architecture Decision Record in `docs/adr/`.

```text
Record a short ADR in docs/adr/ explaining why financial records use deactivation instead of permanent deletion.
```

Keep feature-specific rules in `plans/<module>/design.md`, and reserve `docs/adr/` for choices that affect the whole project.

Next, use ready-made prompts for day-to-day updates in [Ask for changes](/docs/guides/skills-and-prompts/).
