---
title: "Skills reference"
description: "Find the skill for a Carta task, identify the files it covers, and check how your project receives skill updates."
---

Each skill lives in `.agents/skills/<name>/SKILL.md`. Its description tells the agent when to use it. The body gives the procedure and links to any templates or supporting instructions.

Open the project root so your agent can find `AGENTS.md` and the local skills. If your tool does not recognize a name such as `$carta-module-development`, give it the file path.

```text
Read AGENTS.md and .agents/skills/carta-module-development/SKILL.md.
Review the Products module against plans/products/design.md.
Give me findings with file paths. Leave the checkout unchanged.
```

## Module work

Start with [the agent workflow](/docs/agents/). The development skill selects supporting skills as the task requires them.

| Skill | Responsibility |
| --- | --- |
| `$carta-module-design` | Survey existing behavior or draft and revise `plans/<module>/design.md` for approval. |
| `$carta-module-development` | Implement, extend, or review a module across data, API, and web. |
| `$api-conventions` | Define tables, schemas, Sprindle routes, access checks, and transactions in `apps/api`. |
| `$web-ui-surfaces` | Choose Loom resources, pages, filters, dialogs, and navigation in `apps/web`. |
| `$build-resource-form` | Configure form fields, conversions, related records, file inputs, and submission. |
| `$verify-carta-module` | Choose evidence for changed behavior and check the delivered result. |
| `$test-audit` | Evaluate which tests catch distinct failures before adding, changing, or reviewing tests. |

For a task that spans several layers, name the goal once.

```text
Use $carta-module-development to implement the approved Products
design. Follow our project conventions for forms and access.
Show what an editor can save and what a viewer can read.
```

## Project maintenance

| Skill | Responsibility |
| --- | --- |
| `$domain-modeling` | Define terms in `CONTEXT.md` and record consequential decisions in `docs/adr/`. Module rules stay in the module design. |
| `$carta-audit` | Assess Sprindle and Loom against the framework quality profile. Use the development skill for application module reviews. |
| `$improve` | Audit a codebase and prioritize changes. In Carta, write plans under `advisor-plans/` and request execution separately. |
| `$writing-for-agents` | Edit instructions such as `AGENTS.md` and skill text. |
| `$skill-creator` | Define a skill's scope, selection criteria, and supporting files. |

## Skill sources and updates

Use the instructions in your checkout when you work on that version of the project. Carta's [skill sync workflow](https://github.com/southneuhof/carta/blob/main/.github/workflows/sync-skills.yml) copies the project skills to [southneuhof/skills](https://github.com/southneuhof/skills) when the workflow runs. It does not update your local checkout.

For a project missing a skill, the root script accepts its name.

```sh
pnpm skills:add carta-module-development
```

The underlying command is `npx skills@latest add southneuhof/skills --skill carta-module-development`. Check the selected installation location and any companion skills the file links to.

`pnpm skills:update` runs `npx skills update` for skills the installer tracks. Review local changes before you run it. Check the resulting diff and linked files afterward. [Framework package updates](/docs/workflow/update/) follow a separate procedure.
