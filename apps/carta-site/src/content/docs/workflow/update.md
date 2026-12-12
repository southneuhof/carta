---
title: "Update Carta packages"
description: "Ask an agent to update framework packages in a downstream project, protect local work, and report the checks after the merge."
---

Use this procedure in a project that keeps Carta's Git history and the package directories under `packages/`. Carta pulls framework code as Git subtrees. Your project owns the applications, root tooling, plans, and environment files.

## Inspect the available sources

To find out what an update would touch, start with a read-only request.

```text
Read docs/framework-sync.md, package.json, and scripts/package-repos.mjs.
Run pnpm packages:status. Report the branch and last local commit
for each package, any local changes, and any missing source.
Do not pull or change files yet.
```

The status command queries remote branches without changing your remotes. Its `last` field shows the most recent **local** commit that touched the package. Record the current project commit and package revisions for comparison after the update.

| Package | Source branch |
| --- | --- |
| `packages/loom` | `main` or the remote default |
| `packages/sprindle` | `main` or the remote default |
| `packages/spool` | `carta`. Spool uses `main` for its standalone release. |
| `packages/utilities` | `main` or the remote default |

## Request the update

An update authorizes local package merges, conflict resolution, and the changes your application needs to use the new contracts. Give the agent any product behavior it must preserve.

```text
Update all Carta framework packages in this project.
Follow docs/framework-sync.md. Protect my local work and keep
the recovery references. Preserve the Products search and our
existing rules for who can edit a product.
Report each package revision before and after the update.
Keep the changes local. Do not push, publish, or deploy.
```

Before the first pull, expect a local backup branch and a clean working tree. If you have local changes, the agent saves tracked and untracked work in a named stash. It records the stash commit ID and leaves ignored files in place.

The root command `pnpm carta:update` runs package pulls, dependency installation, type checks, and tests in that order. If a subtree merge stops on a conflict, the agent must finish the merge and rerun the command for the remaining packages. Check the report for skipped packages. A missing source branch can cause a skip.

## Check the restored project

1. Review the package changes and any migration notes. Check how the agent adapted your application to changed APIs.
2. Confirm that the agent restored local work with `git stash apply --index <recorded-id>` if it saved a stash. Compare the restored changes with the saved work. Retain the stash.
3. Check that the agent reran `pnpm install`, `pnpm type-check`, and `pnpm test` with your local changes restored.
4. Inspect results for affected packages and project routes. If the API changed, confirm that the agent synchronized the [web contract](/docs/http/).
5. Review `git diff --check`, the final Git status, the recovery references, and any missing evidence.

If the new contract conflicts with a local business rule, ask for the specific choice and its effect on your users. Let independent checks continue while you decide.
