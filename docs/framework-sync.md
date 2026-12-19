# Framework sync

Carta projects start from the exported Carta template with a clean initial
commit. Package subtrees are `packages/loom` and `packages/sprindle`. Projects
consume `@southneuhof/spool` from npm. Projects own apps, root tooling, work
records, and environment files. Preserve local settings and project behavior.

Both subtrees track `main` when present, then the remote default.
`pnpm packages:status` reads sources and branches without changing remotes.

## Start a project from Carta

```sh
npx --yes create-carta-app@latest my-project --remote <private-repo-url>
cd my-project
git push -u origin main
```

## Update Carta packages in a project

An update request authorizes package pulls, local merge commits, conflict
resolution, and required changes to apps or tooling. Ask only for unresolved
product decisions. Continue independent work. Pushes, publication, production
changes, unrelated deletion, and whole-repository merges need explicit scope.

1. Read `package.json` and `scripts/package-repos.mjs` for update sources and branches.
2. Inspect branch, status, and diff. Record the starting commit and package revisions. Create a local backup branch. Stash tracked and untracked work by name, record its commit ID, and keep ignored files in place. Start the update with a clean tree and recovery references.
3. Run `pnpm carta:update`. On the first pull in a freshly created project, `packages:pull` matches each package's starting tree against its upstream branch, anchors the subtree, and squash-merges updates while keeping local edits. Resolve conflicts against the new contract and preserve local behavior. Finish the merge and rerun the command for remaining packages. Account for every requested package and report skips.
4. Read fetched changes and migration instructions. Adapt affected callers, apps, and tooling with their owning skills. Sync changed backend contracts with the [wire protocol](architecture/carta-wire-protocol.md). Check changed project routes.
5. Apply saved work with `git stash apply --index` and the recorded ID. Resolve conflicts, compare with the saved changes, and retain the stash.
6. With local work restored, install dependencies and run current root type checks and tests plus required package or behavior checks. Run `git diff --check` and inspect final status.
7. Report package revisions before and after, required local adaptations, recovery references, check results, and blocked or unverified steps.

## Promote framework changes

Keep project-specific changes as marked local commits (for example `local-patch:`).
Split only framework changes intended for adoption, push the split branch to
`southneuhof/carta`, and open a review PR. Use [the workflow template](promote-to-carta.template.yml).
Projects pull from Carta after maintainer review.

Skills are versioned separately under `skills/<name>/` in `southneuhof/skills`.
Install with `npx skills@latest add southneuhof/skills --skill <name>`.
