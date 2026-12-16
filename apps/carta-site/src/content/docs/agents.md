---
title: Working with your agent
description: Use Carta skills to design features, build modules, fix bugs, and verify your agent's work.
---
After you build your first module, you work with your coding agent through short prompts that name the goal and the skill to use. Carta provides built-in guides so you do not have to repeat architecture or testing rules each time.

## What skills do

A skill is a reusable playbook stored inside `.agents/skills/`. Each skill tells your coding agent which steps to follow, which project conventions apply, and which checks to run.

Open the project root in your agent before you send a prompt. At the project root, the agent reads `AGENTS.md` and finds local skills such as `$carta-design` and `$carta-build-module`. If your agent cannot find a skill by name, pass its file path directly, such as `.agents/skills/carta-build-module/SKILL.md`.

## Choosing a task

Match your everyday goal to the prompt pattern below.

| Goal | How to ask your agent |
|---|---|
| Plan a new feature | Ask the agent to draft `plans/<module>/design.md` with `$carta-design` and stop for approval. |
| Build an approved design | Tell the agent you approve `plans/<module>/design.md` and ask it to run `$carta-build-module`. |
| Fix a bug | Ask the agent to reproduce the failure and restore the approved behavior with `$carta-build-module`. |
| Change a rule, stored data, access, or the API | Ask the agent to revise the design with `$carta-design` and wait for approval before it edits code. |
| Review existing code | Ask the agent to inspect a module with `$carta-build-module`, report findings with file paths, and leave files unchanged. |

For a full walkthrough of planning and building a new feature, see [Your first module](/docs/products/).

## Supporting skills

When you run `$carta-build-module`, the agent reads your local changes and the approved design before it edits files. It then loads the [supporting skills](/docs/workflow/skills/) that match the work.

- `$carta-api` guides database tables, Sprindle routes, access checks, and the OpenAPI contract.
- `$carta-web` guides Loom resources, pages, filters, dialogs, and navigation.
- `$carta-forms` guides form fields, value conversions, related records, and submission.
- `$carta-verify` selects the automated tests and browser checks for the behavior that changed.

## Verification

You do not need to read every line of generated code to trust a change. Ask your agent for observed evidence such as automated test results, API response checks, and browser screenshots.

Always ask which checks ran and which checks could not run. Review migrations and seeds before you run them on a shared database. When you check an access rule, verify both the page and the API response. A hidden button alone does not prove that the server rejects a write request.

## Example review

If your project uses the starter's role-based access control template, try this prompt. You can replace the template with your own access rules.

```text
Use $carta-build-module to review the Users list.
Trace the list request from the page to the API.
Which permission does the API require?
Cite the files you inspected. Do not change any files.
```

Compare the answer with the [Users example](/docs/users/). The starter API requires `list-users`. Ask which checks the agent ran and which conclusions it drew from the code.

Your local skill files apply to your checkout. For the latest versions, see [module development](https://github.com/southneuhof/carta/blob/main/.agents/skills/carta-build-module/SKILL.md), [module design](https://github.com/southneuhof/carta/blob/main/.agents/skills/carta-design/SKILL.md), and [verification](https://github.com/southneuhof/carta/blob/main/.agents/skills/carta-verify/SKILL.md).
