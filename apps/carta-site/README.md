# Carta website

The homepage and the docs share one static build. Install workspace dependencies with pnpm and Node.js 24 or newer.

```sh
pnpm --filter @southneuhof/carta-site dev
pnpm --filter @southneuhof/carta-site type-check
pnpm --filter @southneuhof/carta-site build
pnpm --filter @southneuhof/carta-site preview
```

Open `/docs/` on the URL that Astro prints. Use `preview` after `build` to test Pagefind search because `dev` does not build the search index.

## Shared docs kit

The private `@southneuhof/loom-m3-docs-kit` package owns the Astro shell, navigation, search, article layout, and motion. Carta installs a versioned archive from `vendor/`. A clean checkout needs no separate Loom M3 checkout.

Edit the package in `packages/loom-m3-docs-kit` in the Loom M3 repository, pack a new archive, and update `package.json` and `pnpm-lock.yaml` together.

## Edit the site

- Edit the homepage in `public/index.html`. Its styles and scripts stay separate from the docs.
- Add or edit Markdown pages under `src/content/docs/`. Give each page a `title` and `description` in frontmatter.
- Register every page's extensionless path in `src/navigation.ts` to set the sidebar and reading order. The `start` page maps to `/docs/`.

## Publish

Check `/`, `/docs/`, and `/docs/build-a-module/` in the production preview. Test search and direct links. Cloudflare Workers Static Assets serves `dist` using `wrangler.jsonc`.

The Carta mark matches `apps/web/public/carta.svg`. Google Sans Flex and Google Sans Code use the SIL Open Font License under `public/assets/`.
