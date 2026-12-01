# Loom M3 Core

Loom M3 Core provides the tokens, component CSS, and motion for the Vue, React, and Astro packages. It also provides shared value calculations and browser behavior.

## Package paths

| Path | Use |
| --- | --- |
| `@southneuhof/loom-m3-core` | Shared types and helpers that adapters can use during server rendering. Invoke DOM helpers in the browser. |
| `@southneuhof/loom-m3-core/styles/core.css` | The base theme, component styles, motion, and ripple. |
| `@southneuhof/loom-m3-core/styles/tailwind.css` | Core styles and Material color utilities for Tailwind CSS v4. |
| `@southneuhof/loom-m3-core/shapes` | Normalized SVG paths and morphs for all 35 Material 3 Expressive shapes. |
| `@southneuhof/loom-m3-core/dom/*` | Browser helpers shared across adapters, such as ripple and circular progress. |

Put styles and motion shared by all adapters in Core. Use `@southneuhof/loom-m3-web/styles.css` for custom-element styles. Import Web behavior from its feature path, such as `@southneuhof/loom-m3-web/time-picker`, and call the exported `define*()` or `install*()` function in the browser. Each adapter owns its props, slots or children, and lifecycle hooks.

## Verify adapter coverage

Run `pnpm check:loom-m3-parity` from the repository root to check the entries in [the Loom M3 manifest](m3-manifest.json). Run `pnpm check:loom-m3-react-parity` to check the React exports and server-rendered examples.

## Ripple attribution

The press ripple adapts the state machine and geometry of the [`@material/web` ripple](https://github.com/material-components/material-web/tree/main/ripple). Copyright 2022 Google LLC. Licensed under [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0).

## Shape geometry attribution

The shape library uses [the TypeScript port of AndroidX graphics-shapes and Compose MaterialShapes](https://github.com/kyra-labs/m3exp-web/tree/main/packages/m3e-shapes). The port and its AndroidX sources use the Apache License, Version 2.0.
