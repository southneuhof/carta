---
title: Get started
description: Learn how Carta works with an AI coding agent, create a new project, and open the local app.
---
Carta is a starting point and toolkit for business apps such as catalogs, portals, forms, and reports. You and an AI coding agent build and maintain the app together.

If Carta already runs on your computer, skip to [Your first module](/docs/products/).

## How building with an AI works

A coding agent is an app on your computer such as Claude Code, Codex, Cursor, or Antigravity. Unlike a web chat window that returns only text, a coding agent works directly inside your project folder. It reads project files, runs commands, edits code, and checks the running app in a browser.

You and the agent have separate jobs. You decide what the software must do and approve written plans. The agent writes the code, sets up files, and verifies behavior.

Every feature follows three steps.

1. Describe what your team needs in plain language.
2. Review and approve the written plan that the agent drafts.
3. Let the agent build the feature and verify the running app.

## Start a new project

Create a new empty folder on your computer. Open that folder in your AI coding agent. Paste this prompt into the agent.

```text
1. Check whether this computer has Node.js 24 or newer, pnpm, Git, and PostgreSQL.
   If anything is missing, guide me in plain language to install it and wait for me before you continue.
2. Run npx --yes create-carta-app@latest my-app to create a new Carta project named my-app.
3. Read AGENTS.md inside my-app and run pnpm setup:local to create any missing local configuration files.
4. Explain in plain language which settings I need to fill in, such as the local databases and the initial administrator account. Do not print secrets.
5. Stop before you migrate or seed any database.
```

After the prompt finishes, the agent lists the local settings to confirm. These settings configure the local databases on your computer and the first administrator account. For the full list of files and fields, see [local settings](/docs/reference/cli/#local-files).

## Open the app

Confirm that your local database settings point to databases on your computer. If the `my-app` folder is not open in your agent, open it. Then send this prompt.

```text
Check the local prerequisites for Carta.
If a check fails, explain what I need to fix in plain language.
Otherwise, migrate and seed the local development database,
start Carta, and give me the local sign-in link.
```

Open the link in your browser. Sign in with the administrator account you chose. Developers who prefer to run terminal commands directly can use [Commands](/docs/reference/cli/).

## Next steps

Read [How Carta works](/docs/concepts/) to see how the parts of a Carta project fit together. Then follow [Your first module](/docs/products/) to plan, build, and verify a product catalog with your agent.
