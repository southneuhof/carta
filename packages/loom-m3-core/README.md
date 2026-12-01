# Loom M3 Core

Loom M3 Core provides the tokens, component CSS, and motion for the Vue, React, and Astro packages. It also provides shared value calculations and browser behavior.

## Package paths

| Path | Use |
| --- | --- |
| `@southneuhof/loom-m3-core` | Shared types and helpers that adapters can use during server rendering. Invoke DOM helpers in the browser. |
| `@southneuhof/loom-m3-core/styles/core.css` | The base theme, component styles, motion, and ripple. |
| `@southneuhof/loom-m3-core/styles/tailwind.css` | Core styles and Material color utilities for Tailwind CSS v4. |
| `@southneuhof/loom-m3-core/dom/*` | Browser helpers shared across adapters, such as ripple and circular progress. |
| `@southneuhof/loom-m3-core/web/*` | Styles and browser bindings for UI SDK custom elements in React and Astro. |

Put styles and motion shared by all adapters in Core. Use `web/` for behavior that depends on UI SDK custom elements. Each adapter owns its framework bindings, including props, slots or children, and lifecycle hooks.

## UI SDK patch

The workspace applies [a patch to `@ui-sdk/core@0.1.0-beta.19`](../../patches/ui-sdk-core-presence.patch) so popup content stays on screen through its close transition. For a separate pnpm workspace, copy the patch and its `patchedDependencies` entry from [the workspace configuration](../../pnpm-workspace.yaml).

## Verify adapter coverage

Run `pnpm check:loom-m3-parity` from the repository root to check the entries in [the Loom M3 manifest](m3-manifest.json). Run `pnpm check:loom-m3-react-parity` to check the React exports and server-rendered examples.

## Ripple attribution

The press ripple adapts the state machine and geometry of the [`@material/web` ripple](https://github.com/material-components/material-web/tree/main/ripple). Copyright 2022 Google LLC. Licensed under [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0).
