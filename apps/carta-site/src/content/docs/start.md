---
title: Get started
description: Set up Carta with an AI coding agent and launch a business app you own without installing a database server.
---
Carta lets you build and own real business web apps by describing what you need to an AI coding agent, such as Claude Code, Cursor, Codex, or Antigravity. You state the business rules, approve the plan, and let your agent build and test the database, server, and web screens inside your project folder.

## What you need

Install these four tools before you start:

- Node.js 24 or newer
- Git
- pnpm
- An AI coding agent

You do not need to install a PostgreSQL server to start. Carta runs an embedded local PostgreSQL database inside `.local/db/` in your project folder, and your data persists on disk across restarts. Before you deploy to production, switch to a dedicated PostgreSQL server by following [Configure, deploy, and update](/docs/guides/configure-and-deploy/).

## Set up your app with one prompt

Open an empty folder or a parent projects folder in your AI coding agent. Paste this prompt and replace `my-app` with your project name if you want:

```text
Set up a new Carta app named my-app in this folder:
1. Check that Node.js 24 or newer, Git, and pnpm are installed. If anything is missing, stop and give exact install steps.
2. Run npx --yes create-carta-app@latest my-app and read my-app/AGENTS.md.
3. Inside my-app, run pnpm setup:local to create local .env files with the default embedded local databases under .local/db/.
4. Ask if I want to change the starter administrator email and password in apps/api/.env. Never print secrets.
5. Run pnpm module:preflight -- --needs api,web,test, migrate and seed the development database, start the app, and print the local sign-in URL.
```

Your agent checks your machine, creates the workspace, sets up the local database files, creates the initial administrator account, and starts the app.

## Sign in to the starter app

Open `http://localhost:5181`, or open the local URL your agent printed. Sign in with the administrator email and password configured in `apps/api/.env`.

You see the starter dashboard and the **Settings** section with **Users**, **Roles**, and **Permissions**. Your project owns this starter code, so you can keep, extend, or replace it as you build your app.

## Open the project folder before building

Before you ask your agent to build features, close the parent folder and open `my-app` directly as your agent's workspace root. Opening `my-app` directly lets your agent read `AGENTS.md` and `.agents/skills/` automatically on every request.

If you prefer running setup commands by hand in a terminal, see [Commands and workspace](/docs/reference/commands/).

Next, build your first feature in [Build your first module](/docs/build-a-module/).
