---
title: Get started
description: Create a Carta project and run it locally, even on a brand-new computer.
---
## What you need

- An AI agent such as Claude Code, Cursor, Codex, or Antigravity

You do not need to install Git, Node.js, pnpm, or a database server first. Your agent checks your computer, installs any missing tools automatically where possible, creates the project, and starts the app.

For production PostgreSQL and S3 storage later, see [Configure, deploy, and update](/docs/guides/configure-and-deploy/).

## Create and start the app

Open an empty folder in your agent and ask:

```text
Help me set up carta.southneuhof.tech
```

If your agent cannot browse the web, paste this full prompt instead:

```text
Set up a new Carta app named my-app in this folder. Handle as much of the setup automatically as you can, explain progress in plain language, and do not assume I have developer tools installed:
1. Detect my operating system and check whether Git, Node.js 24 or newer, and pnpm are installed.
2. Install any missing or outdated tools automatically using the standard method for my OS (such as winget on Windows, Homebrew or official installers on macOS, or the system package manager on Linux, plus npm install -g pnpm once Node.js is ready). Only ask me to step in when an action requires my input (such as a system password, an OS install prompt, or restarting the terminal), then verify the installed versions before continuing.
3. Run npx --yes create-carta-app@latest my-app and read my-app/AGENTS.md.
4. Inside my-app, run pnpm setup:local to create local configuration, local databases under .local/db/, and local file storage under .local/storage/ with the default starter administrator account (no separate database or object-storage server is needed).
5. Run pnpm module:preflight -- --needs api,web,test,storage, migrate and seed the development database, and start the dev server (pnpm dev) in the background so it stays running.
6. Print the running local sign-in URL and the starter administrator email and password (CARTA_ADMIN_EMAIL and CARTA_ADMIN_PASSWORD from apps/api/.env) in chat, and tell me I can change them later. Do not print other secrets.
7. Remind me to open the my-app folder directly in my agent before asking for new features.
```

To run setup commands manually in a terminal, see [Commands and workspace](/docs/reference/commands/).

## Sign in

Open `http://localhost:5181`, or the URL your agent printed, and sign in with the starter administrator email and password that your agent printed (stored in `apps/api/.env`).

The starter app includes a dashboard and Settings for Users, Roles, and Permissions.

## Open the project folder

Before asking for new features, close the parent folder and open `my-app` as your workspace root.
