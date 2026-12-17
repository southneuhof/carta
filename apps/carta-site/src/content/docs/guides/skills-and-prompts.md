---
title: Prompting and skills
description: Write clear plain-language prompts, see how Carta auto-invokes skills, and manage installed skills.
---
You do not need to memorize or manually invoke Carta skills. Open your coding agent at the workspace root and describe what you want in plain language.

`AGENTS.md` and `.agents/skills/` route your request automatically. For module work, `carta-build-module` acts as the main router skill and pulls in the specialist skills it needs.

## Prompt patterns for day-to-day work

Write short, concrete prompts that state the business goal, any constraints, and whether the agent should edit files.

### Extend an existing module

When a change alters stored fields, permissions, or API contracts, ask the agent to update the design first before editing application code.

```text
Update plans/suppliers/design.md so each supplier can store a tax ID and PDF certificate attachment.
Ask me about any unresolved validation or storage rules, then wait for my approval.
```

Once you approve the updated design, ask the agent to build it:

```text
Implement the approved tax ID and certificate changes in plans/suppliers/design.md.
Run module sync, module verification, and browser proof on the create and edit forms.
```

### Add print or Excel exports

Carta includes `@southneuhof/spool` for native browser print (PDF) and Excel (XLSX) exports wired through Loom views.

```text
Add PDF and XLSX list exports to the Suppliers list.
Restrict exports to users with export-suppliers permission and export only visible columns.
```

### Fix a bug with a regression test

State the expected behavior and the broken behavior so the agent writes a test that fails before the fix and passes afterward.

```text
Fix a bug in Suppliers:
Expected: saving a supplier with a duplicate code in different letter case returns HTTP 409 and shows a field error on code.
Actual: the API returns HTTP 500.
Add a focused API regression test against the test database and run pnpm verify:module.
```

### Review without changing files

Ask for a read-only audit before merging or refactoring a module.

```text
Review apps/api/src/routes/(authenticated)/suppliers and apps/web/src/routes/(authenticated)/suppliers against plans/suppliers/design.md.
Check server-side permission checks, OpenAPI sync, and test quality.
List findings with exact file paths and make no edits.
```

## How automatic skill routing works

Carta stores its workflow playbooks under `.agents/skills/<name>/SKILL.md`. Every skill is auto-invocable, and `AGENTS.md` directs the agent to the matching skill based on the files and task involved.

| Skill | Role in automatic routing |
| --- | --- |
| `carta-build-module` | Main router for building, extending, fixing, or reviewing a module across database, API, and web. Pulls in the skills below as needed. |
| `carta-design` | Surveys existing behavior, drafts or revises `plans/<module>/design.md`, updates `CONTEXT.md`, and records ADRs |
| `carta-api` | Guides Drizzle tables, Zod schemas, Sprindle routes, permissions, and transactions in `apps/api` |
| `carta-web` | Guides Loom resources, list and detail views, filters, dialogs, routes, and navigation in `apps/web` |
| `carta-forms` | Guides form fields, validation schemas, lookup pickers, editable table rows, and file uploads |
| `carta-verify` | Selects test proof, gates test quality, and runs module and browser checks |
| `carta-framework-audit` | Audits `packages/sprindle` or `packages/loom` against the framework quality profile |
| `writing-for-agents` | Guides edits to `AGENTS.md` or skill files |

## Manual fallback for other agents

If you use a coding agent that does not auto-discover `.agents/skills/` or misses a rule, point it at `AGENTS.md` and the main router skill file directly.

```text
Read AGENTS.md and .agents/skills/carta-build-module/SKILL.md.
Review the Suppliers module against plans/suppliers/design.md and report any gaps with file paths.
Do not edit any files.
```

In agents that support explicit skill invocation, you can also mention `$carta-build-module` or another skill name to force it.

## Install and update skills

Your agent reads skills from `.agents/skills/` inside your checkout. Carta publishes shared skills in `southneuhof/skills`.

Install a single skill from the workspace root:

```sh
pnpm skills:add carta-build-module
```

Update tracked skills from the workspace root:

```sh
pnpm skills:update
```

Review `git diff` after running `pnpm skills:update` so you keep any project-specific edits you made locally. Update framework packages separately using [Configure, update, and operate](/docs/guides/configure-and-deploy/).

Next, learn how to verify agent output in [Verify and review changes](/docs/guides/verify-and-review/).
