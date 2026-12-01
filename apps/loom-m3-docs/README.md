# Loom M3 docs

From the workspace root, run the docs server.

```sh
pnpm --filter @southneuhof/loom-m3-docs dev
```

Use Node.js 22.12 or later. The server runs on `http://localhost:5181`.

Build the site and open the local production preview.

```sh
pnpm --filter '@southneuhof/loom-m3-docs...' build
pnpm --filter @southneuhof/loom-m3-docs preview
```

Set `LOOM_M3_DOCS_URL` to the public origin when you build for deployment. Publish the contents of `apps/loom-m3-docs/dist` at the root of a static site. The same build includes `/r/registry.json` and `/r/{name}.json` for shadcn-vue.

## Author homepage motion

Open `/?motion=edit` on the dev server to show the motion controls. Use the Motion graphic selector to open an archived scene. Use the Time slider to pause the loop and inspect any pose. Use Play motion to resume from that pose.

For Shape tiles, edit the outlines and colors in `src/lib/home-motion-art.ts`. Start each outline near the top and list its points clockwise in tile coordinates. The art module fits the points to the shared tile outline. If you pass two outlines directly to `outlineMorph` in `src/lib/motion-outlines.ts`, put corresponding features at the same point index.

Edit the shared movement and morph curves in `src/lib/home-motion-scene.ts`. Each spline has a start and end pose with times in seconds, interior times, and control values. The control values shape the curve between the held poses. The spline keeps acceleration continuous, including where it starts and stops. Keep tile positions, sizes, and outlines equal where their roles change. The canvas clips the complete tiles at the viewport edge.

Set a motif's starting angle in radians with `entryRotation` in `src/lib/home-motion-art.ts`. The scene uses the timing of the reference reel for its morph and turn. The tile's color appears as the motif pulls away from the tile edge.

The authored motifs begin with a morph between their compact and rest outlines. `outlineLanding` handles the last part in scene coordinates. The stack uses a spline fitted to the outlines in Jordan Scott's Material.io reel. `outlineTrack` evaluates the spline at display refresh and uses its final outline for the hold and exit.

Open `/?motion=merge` on the dev server to inspect two shapes joining and separating. Adjust the positions, radii, or blend distance in `src/lib/motion-studies.ts`.

## Update component documentation

Update the installation and theming guides in `src/content/docs/`. Edit component summaries and example titles in `src/lib/component-detail-copy.ts`.

The live examples and API tables use the Vue implementation. Edit examples in the Vue workbench and keep each demo filename equal to its registry item name. Import components from the component index files so the docs can show the equivalent paths for a registry install.

Run `pnpm --filter @southneuhof/loom-m3-vue catalog:generate` after changing Vue component props or slots. The docs build regenerates its API data from the same source.

## Add an implementation

Register the implementation and its component entries in `src/lib/component-index.ts`. Use the same item name for each implementation of a component. Add a matching renderer in `src/lib/catalog.ts` with a preview, source example, install command, and API reference. Each preview can load its framework. Astro renders the page and its controls.
