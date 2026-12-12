---
title: Skills
description: Choose a Carta skill and check which version your agent uses.
---

Carta stores each skill in `.agents/skills/<name>/SKILL.md`. The description tells the agent when to use it. The file contains the steps and links to any templates.

Open the project root so the agent can read `AGENTS.md`. If it cannot find a skill by name, give it the path.

```text
Read AGENTS.md and .agents/skills/carta-module-development/SKILL.md.
Review the Products module against plans/products/design.md.
Give me findings with file paths. Leave the checkout unchanged.
```

## Modules

The [development skill](/docs/agents/) selects the other skills it needs.

| Skill | Responsibility |
| --- | --- |
| `$carta-module-design` | Survey existing behavior or draft and revise `plans/<module>/design.md` for approval. |
| `$carta-module-development` | Implement, extend, or review a module across data, API, and web. |
| `$api-conventions` | Define tables, schemas, Sprindle routes, access checks, and transactions in `apps/api`. |
| `$web-ui-surfaces` | Choose Loom resources, pages, filters, dialogs, and navigation in `apps/web`. |
| `$build-resource-form` | Configure form fields, conversions, related records, file inputs, and submission. |
| `$verify-carta-module` | Choose evidence for changed behavior and check the delivered result. |
| `$test-audit` | Evaluate which tests catch distinct failures before adding, changing, or reviewing tests. |

For a change that affects both the API and the web app, describe the task once.

```text
Use $carta-module-development to implement the approved Products
design. Follow our project conventions for forms and access.
Show what an editor can save and what a viewer can read.
```

## Maintenance

| Skill | Responsibility |
| --- | --- |
| `$domain-modeling` | Define terms in `CONTEXT.md` and record consequential decisions in `docs/adr/`. Module rules stay in the module design. |
| `$carta-audit` | Assess Sprindle and Loom against the framework quality profile. Use the development skill for application module reviews. |
| `$improve` | Audit a codebase and prioritize changes. In Carta, write plans under `advisor-plans/` and request execution separately. |
| `$writing-for-agents` | Edit instructions such as `AGENTS.md` and skill text. |
| `$skill-creator` | Define a skill's scope, selection criteria, and supporting files. |

## Installation and updates

Your agent uses the files in your checkout. Carta's [sync workflow](https://github.com/southneuhof/carta/blob/main/.github/workflows/sync-skills.yml) copies skills to [southneuhof/skills](https://github.com/southneuhof/skills). Your local files stay unchanged.

To install a missing skill, run this command at the project root.

```sh
pnpm skills:add carta-module-development
```

The script runs `npx skills@latest add southneuhof/skills --skill carta-module-development`. Check the installation path and the other skills the file links to.

Review local changes before you run `pnpm skills:update`. It runs `npx skills update` for skills the installer tracks. Check the diff and linked files afterward. [Update framework packages](/docs/workflow/update/) separately.
