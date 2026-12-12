---
title: Build with an agent
description: Use Carta’s project skills to turn a business rule into a working module with your coding agent.
---
Describe what your application should do. Your agent drafts a design for you to review. Once you approve it, the agent builds the database, API, and pages and shows you how it checked the result.

Already have a working checkout? [Build your first module](/docs/products/) with the agent.

## Create a project

Install Node.js 24 or later, pnpm, Git, and PostgreSQL. Run the starter in a terminal.

```sh
npx --yes create-carta-app@latest my-app
```

## Open the project in your agent

Open the `my-app` folder in your coding agent. Send this prompt.

```text
Read AGENTS.md and inspect this Carta project.
Run pnpm setup:local to create any missing local config files.
Check which services I need to run the app and its tests.
Tell me which settings I need to fill in, without printing secrets.
Stop before you migrate or seed any database.
```

Set the missing values locally. Use separate development, test, and browser test databases. See [local files](/docs/reference/cli/#local-files) for the settings. The starter uses `apps/api/.env` for the development database and `apps/api/.env.test` for tests. Set the web port and API URL in `apps/web/.env`.

## Start the app

Check the database targets before sending the next prompt.

```text
Check the local API, web, test, and browser prerequisites.
If a check fails, explain what I need to fix.
Otherwise, migrate and seed the local development database,
start Carta, and give me the local sign-in URL.
```

Open the URL and sign in with the administrator account you configured. If you use file storage, ask the agent to check your S3-compatible service too.

## Build your first module

[Design a Products module](/docs/products/). You decide if two product codes that differ only in case can coexist. The agent uses `$carta-module-design` to record the rule and `$carta-module-development` to implement it after approval.

See [Carta Module Development](/docs/agents/) for prompts you can use in an existing project.
