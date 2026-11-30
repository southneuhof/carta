# Loom M3 docs

From the workspace root, run the docs server.

```sh
pnpm --filter @southneuhof/loom-m3-docs dev
```

Use Node.js 22.12 or later. The server runs on `http://localhost:5181`.

Build the site and open the local production preview.

```sh
pnpm --filter @southneuhof/loom-m3-docs build
pnpm --filter @southneuhof/loom-m3-docs preview
```

Set `LOOM_M3_DOCS_URL` to the public origin when you build for deployment. Publish the contents of `apps/loom-m3-docs/dist` at the root of a static site. The same build includes `/r/registry.json` and `/r/{name}.json` for shadcn-vue.

## Regenerate home loop clipping

After you edit `src/assets/home-loop.json`, regenerate the exit contours. The compiler groups fragments by tile, interpolates them in tile coordinates, and writes `src/assets/home-loop-clipping.json`.

```sh
uv run --no-project --with numpy==2.4.6 --with opencv-python-headless==5.1.0.95 \
  python apps/loom-m3-docs/scripts/compile-home-loop-clipping.py
```

## Add an implementation

Register the implementation and its component entries in `src/lib/component-index.ts`. Use the same item name for each implementation of a component. Add a matching renderer in `src/lib/catalog.ts` with a preview, source example, install command, and API reference. Each preview can load its framework. Astro renders the page and its controls.

The Vue implementation uses the demo files in `apps/loom-m3-workbench/src/demos`. Keep each demo filename equal to its registry item name. Use the registry component barrels in each demo. The docs use their registry targets to show imports for the installed files in the code disclosure.
