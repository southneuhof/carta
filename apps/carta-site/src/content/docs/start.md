---
title: Get started
description: Create a Carta project and run it on your machine.
---
Create a new Carta app and start it locally.

## Prerequisites

Install these tools before you start:

- Node.js 24 or newer
- Git
- pnpm
- An AI agent such as Claude Code, Cursor, Codex, or Antigravity

You do not need to install PostgreSQL locally. Carta saves local data in `.local/db/` inside your project folder. When you are ready to deploy, switch to a PostgreSQL server in [Configure, deploy, and update](/docs/guides/configure-and-deploy/).

## Create and start the app

Open an empty folder in your agent and paste this prompt. Replace `my-app` with your project name if you want:

```text
Set up a new Carta app named my-app in this folder:
1. Check that Node.js 24 or newer, Git, and pnpm are installed. If anything is missing, stop and give exact install steps.
2. Run npx --yes create-carta-app@latest my-app and read my-app/AGENTS.md.
3. Inside my-app, run pnpm setup:local to create local .env files with the default local databases under .local/db/.
4. Ask if I want to change the starter administrator email and password in apps/api/.env. Never print secrets.
5. Run pnpm module:preflight -- --needs api,web,test, migrate and seed the development database, start the app, and print the local sign-in URL.
```

To run setup commands by hand in a terminal instead, see [Commands and workspace](/docs/reference/commands/).

## Sign in

Open `http://localhost:5181`, or the URL your agent printed. Sign in with the administrator email and password from `apps/api/.env`.

The starter app includes a dashboard and a Settings section for Users, Roles, and Permissions. All of this code lives in your project, so you can edit or replace it.

## Open the project folder

Before asking for new features, close the parent folder and open `my-app` as your workspace root.

Next, add your first feature in [Build your first module](/docs/build-a-module/).
