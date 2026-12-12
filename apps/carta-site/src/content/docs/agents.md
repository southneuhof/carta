---
title: Carta Module Development
description: Use Carta Module Development to implement, extend, or review a module in your project.
---
Carta includes the **Carta Module Development** skill. Use `$carta-module-development` to give your coding agent a task. The skill tells the agent how to connect the database, API, and Vue pages, and how to check the result.

[Build your first module with an agent](/docs/products/)

Open the Carta project root in your coding agent. Carta keeps its rules in `AGENTS.md` and its skills in `.agents/skills/`. If your agent cannot find a skill by name, ask it to read the corresponding `SKILL.md` file.

## Choose the task

| Your goal | What to ask for |
|---|---|
| Understand an existing module | Ask for a survey or review. Expect findings and file paths. |
| Build a new module | Start with `$carta-module-design`. Review the draft before you approve it. |
| Implement an approved design | Give `$carta-module-development` the path to the design. |
| Fix a bug within the approved behavior | Describe the expected result and how to reproduce the bug. The agent can use the existing design. |
| Change a rule, stored data, access, or the API | Ask for a revised design. Review the changed decisions before implementation. |

## What the skill does

The development skill reads your existing changes and the approved design. It uses the skills that apply to the task.

- `$api-conventions` covers tables, routes, and permissions. The agent builds the OpenAPI contract and generates the web types.
- `$web-ui-surfaces` and `$build-resource-form` guide the resource, views, forms, and navigation.
- `$verify-carta-module` helps the agent choose checks for the behavior that changed.

You decide the business rules and who can perform each action. For a new module, review these decisions in `plans/<module>/design.md`.

## Review the result

Ask what changed, which commands ran, and what the agent could not verify. Check the migration and seed changes before you use a shared database. For a new page, inspect the browser evidence. A screenshot of a hidden button cannot prove that the API denies access.

## Example review

The starter includes a template for role-based access control (RBAC). You can adapt or replace it. If your project still uses the template, try this review.

```text
Use $carta-module-development to review the Users list.
Trace the list request from the page to the API.
Which permission does the API require?
Cite the files you inspected. Do not change any files.
```

Check the answer against [the Users example](/docs/users/). The starter API requires `list-users`. Ask the agent to distinguish what it read in the code from what it ran.

The skill files in your checkout describe the workflow for your version of Carta. The current source is available for [module development](https://github.com/southneuhof/carta/blob/main/.agents/skills/carta-module-development/SKILL.md), [module design](https://github.com/southneuhof/carta/blob/main/.agents/skills/carta-module-design/SKILL.md), and [verification](https://github.com/southneuhof/carta/blob/main/.agents/skills/verify-carta-module/SKILL.md).
