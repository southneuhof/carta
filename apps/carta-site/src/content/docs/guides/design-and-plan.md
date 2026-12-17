---
title: Plan features
description: Decide when to plan first, write clear rules, approve designs, and keep domain terms consistent.
---
Before adding a feature or changing data, permissions, or workflows, write down what you want and have your agent draft a plan in `plans/<module>/design.md`.

## When to plan first

Small fixes do not need a plan file.

| Request | What happens |
| --- | --- |
| Question about the app | Agent reads the code and answers without editing files |
| New feature | Agent writes `plans/<module>/design.md` for approval |
| Rule, data, or access change | Agent updates `plans/<module>/design.md` for approval |
| Small fix within current rules | Agent applies the fix and runs checks |
| Shared term or project-wide decision | Agent updates `CONTEXT.md` or writes a note in `docs/adr/` |

## What to specify

Focus on the business decisions only you can make:

- **Access.** Say who can view, create, edit, approve, or delete records, and whether users can touch only their own records.
- **Data.** List required fields, unique fields including letter case, calculated totals, and links to other modules.
- **Workflows.** List valid statuses, who can change them, and what happens on conflicting updates.
- **History.** State whether records are deactivated, locked after approval, or deleted.
- **Files and exports.** State whether users attach files, print PDFs, or export Excel files.

Example prompt:

```text
Write an initial plan in plans/purchase-orders/design.md.

Business rules:
- Buyers create draft purchase orders linked to an active supplier.
- A submitted order locks line items and requires a manager to approve or reject it.
- Approved orders can be exported as PDF and XLSX.
- Only draft orders can be deleted, and only by the creator or an admin.

Ask me only about unresolved product rules. Do not write application code yet.
```

## Review and approve a plan

Each plan file tracks two status lines at the top: `Design`, which is `Draft` or `Approved`, and `Implementation`, which is `Not started`, `In progress`, `Current`, or `Needs update`. Changes to data, access, or behavior reset `Design` to `Draft`.

Before approving, check that:

1. Access rules match who should see or edit data.
2. Error and conflict cases state what happens and what the user sees.
3. No open questions remain unanswered.
4. Out-of-scope items are listed clearly.

## Keep terms consistent

When your business uses specific names that might get mixed up, store them in `CONTEXT.md`:

```text
Add "Work Order" and "Dispatch" to CONTEXT.md.
Note that "Job" and "Ticket" are ambiguous synonyms we should avoid.
```

## Record project-wide decisions

For decisions that affect the whole repository and are hard to reverse, save a short note in `docs/adr/`:

```text
Record a short ADR in docs/adr/ explaining why financial records use deactivation instead of permanent deletion.
```

Next, see prompt patterns for day-to-day edits in [Ask for changes](/docs/guides/skills-and-prompts/).
