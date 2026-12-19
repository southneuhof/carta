# Framework sync

Carta projects start from the exported Carta template with a clean initial
commit and a `.carta.json` file recording the starting Carta commit SHA.
Projects keep `packages/loom` and `packages/sprindle` locally so each instance
can customize them, and consume `@southneuhof/spool` from npm. Projects own
app-specific files (`README.md`, `CONTEXT.md`, `plans/`, `apps/api/drizzle/`,
`.env*`, and `.local/`). Preserve local settings and project behavior.

## Start a project from Carta

```sh
npx --yes create-carta-app@latest my-project --remote <private-repo-url>
cd my-project
git push -u origin main
```

## Update Carta in a project

An update request authorizes running `pnpm carta:update`, resolving merge
conflicts, adapting callers to new framework contracts, and running required
checks. Ask only for unresolved product decisions. Continue independent work.
Pushes, publication, production changes, and unrelated deletions need explicit
scope.

1. Preview incoming commits and changed files without modifying the tree:
   ```sh
   pnpm carta:update --check
   ```
   Pass `--to <branch-tag-or-sha>` to target a specific revision, or `--from <sha>` once if `.carta.json` does not exist yet.
2. Start with a clean working tree. `pnpm carta:update` automatically creates a recovery branch (`carta-backup/<timestamp>`) at `HEAD` before changing any file.
3. Run the update:
   ```sh
   pnpm carta:update
   ```
   By default this 3-way merges all exported Carta changes from `.carta.json` to `main` across `packages/`, `.agents/skills/`, `scripts/`, `docs/`, `.github/workflows/`, root config, `apps/api/`, and `apps/web/`, while skipping app-owned paths (`README.md`, `CONTEXT.md`, `plans/`, `apps/api/drizzle/`, and `pnpm-lock.yaml`). Pass `--only packages,skills,scripts` to limit the merge to specific scopes.
4. If Git reports merge conflicts or `pnpm type-check` / `pnpm test` fails on caller adaptations, resolve the conflicts and adapt affected callers, apps, and tooling using their owning skills, then finish with:
   ```sh
   pnpm carta:update --continue
   ```
   To discard an in-progress update and restore the starting commit, run:
   ```sh
   pnpm carta:update --abort
   ```
5. Report the starting and target Carta commits, backup branch name, adapted files, check results, and any blocked or unverified steps.

## Promote framework changes

Keep project-specific changes as marked local commits (for example `local-patch:`).
Split only framework changes intended for adoption, push the split branch to
`southneuhof/carta`, and open a review PR. Use [the workflow template](promote-to-carta.template.yml).
Projects pull from Carta after maintainer review.

Optional extra skills are versioned under `skills/<name>/` in `southneuhof/skills`.
Install with `npx skills@latest add southneuhof/skills --skill <name>`.
