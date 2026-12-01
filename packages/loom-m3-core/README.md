# Loom M3 Core

Loom M3 Core provides tokens, component CSS, motion, value calculations, and DOM helpers. Its JavaScript entry points are safe to import on the server. Core uses framework-free primitives from `@ui-sdk/core`.

## Package paths

| Path | Use |
| --- | --- |
| `@southneuhof/loom-m3-core` | Shared types and helpers that adapters can use during server rendering. Invoke DOM helpers in the browser. |
| `@southneuhof/loom-m3-core/styles/core.css` | The base theme, component styles, motion, and ripple. |
| `@southneuhof/loom-m3-core/styles/tailwind.css` | Core styles and Material color utilities for Tailwind CSS v4. |
| `@southneuhof/loom-m3-core/icons`, `/math/slider`, `/contracts` | Shared icon paths, slider geometry, and component defaults. |
| `@southneuhof/loom-m3-core/date-picker`, `/time-picker` | Date and time calculations. |
| `@southneuhof/loom-m3-core/shapes` | Normalized SVG paths and morphs for all 35 Material 3 Expressive shapes. |
| `@southneuhof/loom-m3-core/dom/*` | Browser helpers shared across adapters, including `/dom/context-menu` and `/dom/date-picker-keyboard`. |
| `@southneuhof/loom-m3-core/tailwind` | `twCn` and `cn` merge conflicting Tailwind utilities. Install the optional `tailwind-merge` peer to use this path. |

The Vue adapter uses Core and `@ui-sdk/vue`. The React adapter uses Core and `@ui-sdk/react`. The Astro adapter uses Core, Loom M3 Web, and `@ui-sdk/web`. Loom M3 Web provides styles and browser bindings for custom elements.

The root `cn` helper joins class values in order. It preserves conflicting utilities.

## Build in the workspace

Run `pnpm --filter '@southneuhof/loom-m3-web...' build` before running package checks directly on a fresh checkout. Run it again after editing Core or Web source to refresh the compiled files. The app development scripts and Turbo build tasks build these dependencies before starting.

## Verify adapter coverage

Run `pnpm check:loom-m3-parity` from the repository root to check the adapter exports and the entries in the Loom M3 manifest. Run `pnpm check:loom-m3-react-parity` to check the React server-rendered examples.

## Ripple attribution

The press ripple adapts the state machine and geometry of the [`@material/web` ripple](https://github.com/material-components/material-web/tree/main/ripple). Copyright 2022 Google LLC. Licensed under [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0).

## Shape geometry attribution

The shape library uses [the TypeScript port of AndroidX graphics-shapes and Compose MaterialShapes](https://github.com/kyra-labs/m3exp-web/tree/main/packages/m3e-shapes). The port and its AndroidX sources use the Apache License, Version 2.0.
