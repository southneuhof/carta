---
title: Design and plan modules
description: Align with your agent using plans/<module>/design.md, CONTEXT.md, and ADRs before writing code.
---
Before you add a new module, make a material change to behavior, data, permissions, or API contracts, or survey existing code, describe what you want in plain language. `AGENTS.md` automatically loads `carta-design` for these tasks.

## When to design first

Carta classifies requests into five types so you do not write unnecessary documents for small fixes:

| Request type | What your agent does |
| --- | --- |
| Survey | Inspects code and reports findings without writing a design or editing files |
| New module or independent workflow | Writes an initial `plans/<module>/design.md` for your approval |
| Material change to behavior, data, access, or API | Updates the affected design decisions in `plans/<module>/design.md` for approval |
| Maintenance within the current contract | Implements directly using existing decisions |
| Shared domain term or costly architectural trade-off | Updates `CONTEXT.md` or records an ADR in `docs/adr/` |

## What to include in your design prompt

Give your agent business rules, not implementation boilerplate. Carta skills already define file paths, Drizzle patterns, HTTP response shapes, and Loom component choices.

Focus your prompt on the decisions only you can make:

- **Users and access.** State which roles can list, view, create, edit, approve, or delete records, and whether access depends on record ownership.
- **Data rules.** State required fields, uniqueness constraints (including case sensitivity), computed totals, and relationships to other modules.
- **State transitions.** State valid statuses, who can trigger each transition, and what happens when two users act at the same time.
- **Deletion and history.** State whether records are soft-deleted, deactivated, immutable after approval, or permanently removed.
- **Files and exports.** State whether users attach files, print reports, or export spreadsheets.

```text
Write an initial module design in plans/purchase-orders/design.md.

Business rules:
- Buyers create draft purchase orders linked to an active supplier.
- A submitted order locks line items and requires a manager to approve or reject it.
- Approved orders can be exported as PDF and XLSX.
- Only draft orders can be deleted, and only by the creator or an admin.

Ask me only about unresolved product rules.
```

## Review and approve `plans/<module>/design.md`

Each module design tracks two status fields at the top of the file:

- `Design` starts as `Draft` and changes to `Approved` only when you explicitly approve it. A material revision reverts `Design` back to `Draft`.
- `Implementation` tracks `Not started`, `In progress`, `Current`, or `Needs update`. The agent marks it `Current` only after both code checks and browser proof pass.

Before you approve a design, verify four sections:

1. Permissions and server-side access checks match your security rules.
2. Edge cases, rejections, and conflict states are stated by trigger, result, and next step.
3. Unresolved assumptions are answered instead of left vague.
4. Exclusions clearly list what is out of scope for this iteration.

## Record domain terms and trade-offs

Two small files keep multi-module apps coherent as your project grows.

### Shared vocabulary in `CONTEXT.md`

When your business uses specific terms that an agent might confuse, ask your agent to add them to `CONTEXT.md`.

```text
Add "Work Order" and "Dispatch" to CONTEXT.md.
Note that "Job" and "Ticket" are ambiguous synonyms we should avoid.
```

Every future session reads `CONTEXT.md` and uses the exact same names in tables, API paths, and UI labels.

### Architecture Decision Records in `docs/adr/`

When you make a trade-off that is costly to reverse or surprising without context, ask your agent to record an ADR under `docs/adr/NNNN-slug.md`.

```text
Record an ADR in docs/adr/ for choosing soft-deactivation over hard deletion on financial records.
```

Keep module-specific business rules in `plans/<module>/design.md` and reserve ADRs for cross-module or project-wide decisions.

Next, learn how prompt routing and skills work in [Prompting and skills](/docs/guides/skills-and-prompts/).
