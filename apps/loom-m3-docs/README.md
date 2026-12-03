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

## Deploy the docs and registries

Set `LOOM_M3_DOCS_URL` to the public origin before you build. Publish `apps/loom-m3-docs/dist` at the root of the static site. The docs build includes each registry index and its item JSON files.

| Implementation | Installation guide | Registry item path | Example command |
| --- | --- | --- | --- |
| Vue | `/vue/installation/` | `/r/{name}.json` | `npx shadcn-vue@latest add @loom-m3/theme @loom-m3/button` |
| React | `/react/installation/` | `/r/react/{name}.json` | `npx shadcn@latest add @loom-m3-react/button` |
| Astro | `/astro/installation/` | `/r/astro/{name}.json` | `npx shadcn@latest add @loom-m3-astro/button` |
| Web | `/web/installation/` | `/r/web/{name}.json` | `npx shadcn@latest add @loom-m3-web/button` |

Each guide shows the `components.json` configuration and how to import the copied files. For React, Astro, and Web, a component install also copies the theme. The CLI installs package dependencies through the consumer's package manager. Make Loom M3 Core and the Web package that Astro uses available before you announce the registry URLs.

For React, Astro, and Web, use `all` in place of `button` to install the full catalog. For Vue, run `npx shadcn-vue@latest add @loom-m3/all`. Each `all` item includes the theme.

## Author homepage motion

Open `/?motion=edit` on the dev server to show the motion controls. Use the Motion graphic selector to open an archived scene. Use the Time slider to pause the loop and inspect any pose. Use Play motion to resume from that pose.

For Shape tiles, edit the outlines and colors in `src/lib/home-motion-art.ts`. Start each outline near the top and list its points clockwise in tile coordinates. The art module fits the points to the shared tile outline. If you pass two outlines directly to `outlineMorph` in `src/lib/motion-outlines.ts`, put corresponding features at the same point index.

Edit the shared movement and morph curves in `src/lib/home-motion-scene.ts`. Each spline has a start and end pose with times in seconds, interior times, and control values. The control values shape the curve between the held poses. The spline keeps acceleration continuous, including where it starts and stops. Keep tile positions, sizes, and outlines equal where their roles change. The canvas clips the complete tiles at the viewport edge.

Set a motif's starting angle in radians with `entryRotation` in `src/lib/home-motion-art.ts`. The scene uses the timing of the reference reel for its morph and turn. The tile's color appears as the motif pulls away from the tile edge.

The authored motifs begin with a morph between their compact and rest outlines. `outlineLanding` handles the last part in scene coordinates. The stack uses a spline fitted to the outlines in Jordan Scott's Material.io reel. `outlineTrack` evaluates the spline at display refresh and uses its final outline for the hold and exit.

Open `/?motion=merge` on the dev server to inspect two shapes joining and separating. Adjust the positions, radii, or blend distance in `src/lib/motion-studies.ts`.

## Update component documentation

Update the installation guides in `src/components/InstallationGuide.astro` and `src/components/RegistryConfig.astro`. Update the theming guide in `src/content/docs/theming.md`. Edit component summaries and example titles in `src/lib/component-detail-copy.ts`.

The docs show live examples and API tables for Web, Vue, React, and Astro. Keep each demo filename equal to its component family name. Edit Vue examples in the Vue workbench. Import Vue components from the component index files so the docs can show the equivalent paths for a registry install.

Run `pnpm --filter @southneuhof/loom-m3-vue catalog:generate` after changing Vue component props or slots. The docs build regenerates its API data from the same source.

## Add an implementation

Register the implementation and its component entries in `src/lib/component-index.ts`. Use the same item name for each implementation of a component. Add a matching renderer in `src/lib/catalog.ts` with a preview, source example, install command, and API reference. Each preview can load its framework. Astro renders the page and its controls.
