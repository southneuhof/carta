# Loom M3 multi-framework architecture plan

## Goal

Turn Loom M3 into a layered, framework-agnostic Material 3 Expressive design system with one shared core and thin per-framework adapters. `shadcn` copy-paste registries become one distribution path alongside npm installs, Astro, Vue, future React, and future Web Components.

## Package layout and dependency graph

```text
@southneuhof/loom-m3-core  (Phase 1, zero framework deps)
 ├── @southneuhof/loom-m3-astro  (Phase 2, core CSS + @ui-sdk/web)
 │    └── apps/loom-m3-docs      (Phase 2, drop bespoke .docs-action CSS and Vue chrome)
 ├── @southneuhof/loom-m3-vue    (Phase 3, core CSS + @ui-sdk/vue + thin shadcn-vue registry)
 │    ├── packages/loom          (Phase 3 cutover, remove Reka leaks)
 │    ├── apps/web               (Phase 3 cutover, fix 3 shell files)
 │    └── apps/loom-m3-workbench (Phase 3 cutover)
 └── @southneuhof/loom-m3-react  (Future, core CSS + @ui-sdk/react + thin shadcn registry)
```

## Non-negotiable boundary rules

1. `@southneuhof/loom-m3-core` imports zero frontend frameworks or framework adapters.
2. Pure CSS entrypoints in `@southneuhof/loom-m3-core` (`base.css`, `components.css`, `core.css`, `components/*.css`) contain zero Tailwind directives (`@theme`, `@utility`, `@apply`) and place all component rules inside `@layer components` with `:where(...)` specificity so consumer CSS and Tailwind utilities override cleanly.
3. `@southneuhof/loom-m3-vue` exposes only Loom M3 names: stable props, `asChild` triggers, `--m3-trigger-width`, and Loom M3 focus and outside-interaction hooks. No `--reka-*` or `--ui-sdk-*` tokens leak into `@southneuhof/loom` or `apps/web`.
4. `shadcn-vue` registry items stay thin: copied files import `@southneuhof/loom-m3-core` and `@ui-sdk/vue`.

## Phase 1: `@southneuhof/loom-m3-core`

- [ ] Locate the original prototype evidence in `ui-sdk-prototype/REPORT.md`. The report was unavailable for final verification.
- [x] Files: new `packages/loom-m3-core/**` only. Zero edits to `packages/loom-m3`, `packages/loom`, `apps/web`, or `apps/loom-m3-docs` in this phase.
- [x] Change: create `@southneuhof/loom-m3-core` with pure CSS tokens, palettes, typography, shape, elevation, state layers, `motion.css` supporting UI SDK and Reka attributes, modular semantic CSS for all 37 M3 component families, optional Tailwind v4 bridge (`tokens.css`, `tailwind.css`), shared domain types, `cn`, pure DOM helpers (`outside-guard`, `trigger-width`, `menu-motion`), and `progress` math.
- [x] Verification:
  - Unit: boundary check proves zero framework imports and zero Tailwind directives in pure CSS files; unit tests verify DOM helpers and math.
  - Live (Chromium): plain CSS page without Tailwind verifies M3 styles across light and dark themes; Tailwind v4 page proves utility overrides beat `@layer components` without `!important`.
  - Perf: with CSS imports inlined, `base.css` measured 30,209 B raw and 4,303 B gzip. `components.css` measured 157,268 B raw and 15,343 B gzip. `core.css` measured 187,485 B raw and 19,143 B gzip, below the 25 KB limit.

## Phase 2: `@southneuhof/loom-m3-astro` and `apps/loom-m3-docs`

- [x] Depends on: Phase 1 type, unit, and Chromium checks pass.
- [x] Files: new `packages/loom-m3-astro/**` and changes in `apps/loom-m3-docs/**`. Zero edits to `packages/loom` or `apps/web` in this phase.
- [x] Change: build zero-JS `.astro` components backed by `@southneuhof/loom-m3-core` for static M3 components (`Button`, `IconButton`, `Card`, `Badge`, `Chip`, `Divider`, `ListItem`, `LoadingIndicator`, `Progress`, `Skeleton`, `NavigationRail`, `NavigationBar`, `TextField`, `Textarea`, `SearchBar`, `Toolbar`) plus `@ui-sdk/web` interactive Astro components (`Menu`, `Select`, `Dialog`, `Popover`, `Tabs`, `Accordion`, `Switch`, `Tooltip`). Migrate `apps/loom-m3-docs` shell and homepage off bespoke `.docs-action` and `.docs-nav-link` CSS.
- [x] Verification:
  - Unit / type-check: `astro check` and `astro build` pass with zero errors.
  - Live (Chromium): verify `apps/loom-m3-docs` homepage, navigation, and component docs at 1440px and 375px in light and dark modes. Verify static buttons with JavaScript disabled and exercise `@ui-sdk/web` overlays in the Astro fixture.
  - Perf: the homepage and component index load 0 B of Vue runtime. The Astro switch fixture loads 25,654 B gzip of JavaScript including `@ui-sdk/web/switch` and its dependencies. The fixture with all interactive entries loads 110,506 B gzip.

## Phase 3: `@southneuhof/loom-m3-vue` on `@ui-sdk/vue`, thin registry, and Carta cutover

- [x] Core passes type checking, unit tests, and Chromium tests.
- [x] Implement the Vue adapter in Phase 3A with stable props, slots, `v-model`, `asChild`, `--m3-trigger-width`, and outside-interaction hooks.
- [x] Complete the Phase 3B cutover for Loom, Carta web, the workbench, and the docs. Remove the legacy package and dependency. Verify the source and lockfile scans.
- [x] Verify the thin `shadcn-vue` registry in a clean app and update the catalogs.
- [x] Verify startup animation, command palette focus, mobile drawer and profile menu, pagination, location search, dialog outside interaction, and docs and workbench demos in local Chromium.
- [x] Pass the final beta.19 type checks, tests, builds, catalogs, and surface architecture checks. All 80 Vue Chromium tests and 60 Loom Chromium tests passed.
- [x] Verify the local Carta sign-in UI in Chromium at 1440px and 375px in light and dark modes. All four combinations rendered with zero uncaught page errors.
- [ ] Verify zero console errors on the local Carta dev server. An anonymous `/me` request returned HTTP 401 in each run.
- [ ] Check the deployed Carta app in Chromium at 1440px and 375px in light and dark modes. Verify menus, selects, dialogs, TinyMCE outside interactions, and overlay exit animations.
- [x] Compare Vite production bundle gzip sizes against the pre-migration baseline. Total JS changed from 1,297,461 B to 1,388,215 B, CSS from 78,243 B to 88,740 B, and entry JS from 6,726 B to 6,766 B. Both builds used Vite 8.1.4.
- [x] Verify `@ui-sdk/core` subpath tree-shaking. The 92 production JS chunks contain none of the five unused SDK entries.
