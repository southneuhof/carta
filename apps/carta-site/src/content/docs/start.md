---
title: Get started
description: Create a Carta project and run it locally.
---
## Prerequisites

- Node.js 24 or newer
- Git
- pnpm
- An AI agent such as Claude Code, Cursor, Codex, or Antigravity

No database server is needed locally. For production PostgreSQL, see [Configure, deploy, and update](/docs/guides/configure-and-deploy/).

## Create and start the app

Open an empty folder in your agent and paste this prompt:

```text
Set up a new Carta app named my-app in this folder:
1. Check that Node.js 24 or newer, Git, and pnpm are installed. If anything is missing, stop and give exact install steps.
2. Run npx --yes create-carta-app@latest my-app and read my-app/AGENTS.md.
3. Inside my-app, run pnpm setup:local to create local .env files with the default local databases under .local/db/.
4. Ask if I want to change the starter administrator email and password in apps/api/.env. Never print secrets.
5. Run pnpm module:preflight -- --needs api,web,test, migrate and seed the development database, start the app, and print the local sign-in URL.
```

To run setup commands manually in a terminal, see [Commands and workspace](/docs/reference/commands/).

## Sign in

Open `http://localhost:5181`, or the URL your agent printed, and sign in with the credentials from `apps/api/.env`.

The starter app includes a dashboard and Settings for Users, Roles, and Permissions.

## Open the project folder

Before asking for new features, close the parent folder and open `my-app` as your workspace root.
